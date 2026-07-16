export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 180;

// Simple in-memory cache, saves the most recently generated PDF for browser viewer download reuse
// Uses globalThis to persist, avoiding cache loss from dev/HMR or multi-instance module reloads
declare global {
  var __PDF_CACHE__: Map<string, { data: Uint8Array; expires: number }> | undefined;
}
const PDF_CACHE: Map<string, { data: Uint8Array; expires: number }> =
  globalThis.__PDF_CACHE__ ?? (globalThis.__PDF_CACHE__ = new Map());

function setPdfTokenCookie(token: string) {
  // Valid for 5 minutes
  const maxAge = 300;
  return `pdfToken=${token}; Path=/api/pdf; Max-Age=${maxAge}; SameSite=Lax`;
}

function getPdfTokenFromRequest(req: Request): string | null {
  const cookie = req.headers.get("cookie") || "";
  const m = cookie.match(/(?:^|;\s*)pdfToken=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

function getOrigin(req: Request) {
  try {
    const u = new URL(req.url);
    if (u.origin) return u.origin;
  } catch { }
  const proto = (req.headers.get("x-forwarded-proto") || req.headers.get("scheme") || "http").split(",")[0].trim();
  const host = (req.headers.get("x-forwarded-host") || req.headers.get("host") || "").split(",")[0].trim();
  if (!host) return "";
  return `${proto}://${host}`;
}

async function toDataUrlIfRemote(url?: string): Promise<string | undefined> {
  if (!url) return undefined;
  if (/^data:/i.test(url)) return url;
  if (/^blob:/i.test(url)) return undefined;
  if (!/^https?:\/\//i.test(url)) return url;
  try {
    const res = await fetch(url);
    if (!res.ok) return url;
    const ct = res.headers.get("content-type") || "application/octet-stream";
    const buf = Buffer.from(await res.arrayBuffer());
    return `data:${ct};base64,${buf.toString("base64")}`;
  } catch {
    return url;
  }
}

export async function POST(
  req: Request,
  ctx: { params: Promise<{ filename: string }> | { filename: string } }
) {
  try {
    const [{ default: chromium }, { default: puppeteer }] = await Promise.all([
      import("@sparticuz/chromium"),
      import("puppeteer-core"),
    ]);

    // Body parsing: JSON, form, or raw text(JSON)
    let resumeData: import("@/types/resume").ResumeData | null = null;
    const ct = (req.headers.get("content-type") || "").toLowerCase();
    if (ct.includes("application/json")) {
      const body = await req.json().catch(() => null);
      resumeData = body?.resumeData ?? body;
    } else if (ct.includes("application/x-www-form-urlencoded") || ct.includes("multipart/form-data")) {
      try {
        const form = await req.formData();
        const val = form.get("resumeData");
        if (typeof val === "string") {
          resumeData = JSON.parse(val);
        } else if (val instanceof Blob) {
          const text = await val.text();
          resumeData = JSON.parse(text);
        }
      } catch { }
    } else {
      const text = await req.text().catch(() => "");
      if (text) {
        try { resumeData = JSON.parse(text); } catch { }
      }
    }

    if (!resumeData) {
      return new Response(JSON.stringify({ error: "Missing resumeData" }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }

    const origin = getOrigin(req);
    if (!origin) {
      return new Response(JSON.stringify({ error: "Cannot resolve origin" }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }
    const url = `${origin}/print`;

    const envPath = process.env.PUPPETEER_EXECUTABLE_PATH || process.env.CHROME_PATH || "";
    const executablePath = envPath || (await chromium.executablePath());
    if (!executablePath) {
      return new Response(JSON.stringify({ error: "Chromium executable not found (set PUPPETEER_EXECUTABLE_PATH)" }), {
        status: 503,
        headers: { "content-type": "application/json" },
      });
    }
    const usingSystemChrome = !!envPath;
    const launchArgs = usingSystemChrome
      ? ["--headless=new", "--disable-gpu", "--no-sandbox", "--disable-dev-shm-usage"]
      : chromium.args;
    const headless: import('puppeteer-core').LaunchOptions["headless"] = usingSystemChrome ? true : chromium.headless;
    const browser = await puppeteer.launch({
      args: launchArgs,
      defaultViewport: { width: 1200, height: 1600, deviceScaleFactor: 2 },
      executablePath,
      headless,
    });
    const page = await browser.newPage();

    // If SITE_PASSWORD is set, set the same auth cookie as middleware expects
    try {
      const pwd = (process.env.SITE_PASSWORD ?? "").trim();
      if (pwd) {
        const { createHash } = await import("node:crypto");
        const cookieValue = createHash("sha256").update(pwd).digest("hex");
        // Set cookie scoped to current origin so middleware will pass
        await page.setCookie({
          name: "site_auth",
          value: cookieValue,
          url: origin,
          path: "/",
        });
      }
    } catch {
      // Non-fatal: continue without cookie
    }

    // Prepare data: inline avatar if remote
    const preparedData: import("@/types/resume").ResumeData = { ...resumeData } as import("@/types/resume").ResumeData;
    if (preparedData.avatar) {
      preparedData.avatar = await toDataUrlIfRemote(preparedData.avatar);
    }
    await page.evaluateOnNewDocument((data) => {
      try {
        window.sessionStorage.setItem("resumeData", JSON.stringify(data));
      } catch { }
    }, preparedData);
    await page.emulateMediaType("print");
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
    try { await page.waitForSelector(".resume-content, .pdf-preview-mode", { timeout: 20000 }); } catch { await new Promise(r => setTimeout(r, 500)); }
    try {
      const anyPage = page as unknown as { waitForNetworkIdle?: (opts: { idleTime?: number; timeout?: number }) => Promise<void> };
      if (typeof anyPage.waitForNetworkIdle === "function") {
        await anyPage.waitForNetworkIdle({ idleTime: 300, timeout: 10000 });
      } else {
        await new Promise(r => setTimeout(r, 300));
      }
    } catch { await new Promise(r => setTimeout(r, 300)); }
    try {
      await page.waitForFunction(() => {
        const root = document.querySelector('.resume-content');
        if (!root) return false;
        return !!root.querySelector('.ProseMirror, .resume-module p, .resume-module li, .resume-module a, .resume-module span');
      }, { timeout: 30000 });
    } catch { }
    try {
      await page.evaluate(async () => {
        const fonts = (document as unknown as { fonts?: { ready?: Promise<unknown> } }).fonts;
        if (fonts?.ready) {
          await fonts.ready;
        }
      });
    } catch { }

    async function doPrint() {
      return await page.pdf({
        format: "A4",
        printBackground: true,
        displayHeaderFooter: false,
        preferCSSPageSize: true,
      });
    }
    let pdf: Buffer | Uint8Array;
    try {
      pdf = await doPrint();
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e || "");
      if (/Target closed|Execution context was destroyed/i.test(msg)) {
        await new Promise((r) => setTimeout(r, 300));
        pdf = await doPrint();
      } else {
        throw e;
      }
    }
    await browser.close();

    // Content-Disposition with filename from URL param (await params for Next.js dynamic APIs)
    const awaitedParams = await Promise.resolve(
      (ctx as { params: { filename: string } | Promise<{ filename: string }> }).params
    );
    const inputName = awaitedParams.filename || "resume.pdf";

    // Generate and cache token for browser download button reuse (GET requests)
    const token = Math.random().toString(36).slice(2) + Date.now().toString(36);
    PDF_CACHE.set(token, { data: Buffer.from(pdf), expires: Date.now() + 5 * 60 * 1000 });

    // Critical fix: do not return PDF body directly.
    // Some browsers' built-in PDF viewers initiate a new GET request when clicking "download",
    // which does not carry Lax Cookie, causing our Cookie-based cache miss, resulting in "download failed/network error".
    // Here we change to 303 redirect to the GET URL with token, so subsequent viewing and downloading
    // both use the same token-bearing address, no need to rely on Cookies, avoiding download failure.
    const loc = new URL(req.url);
    const redirectUrl = `${loc.origin}/api/pdf/${encodeURIComponent(inputName)}?token=${encodeURIComponent(token)}`;
    return new Response(null, {
      status: 303,
      headers: {
        Location: redirectUrl,
        // Set Cookie once as fallback (also works in same-site scenarios)
        "set-cookie": setPdfTokenCookie(token),
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { "content-type": "application/json" },
    });
  }
}

export async function GET(
  req: Request,
  ctx: { params: Promise<{ filename: string }> | { filename: string } }
) {
  try {
    // Allow token to be carried via URL query parameter or Cookie
    const url = new URL(req.url);
    const tokenFromQuery = url.searchParams.get("token");
    const token = tokenFromQuery || getPdfTokenFromRequest(req);
    const cached = token ? PDF_CACHE.get(token) : undefined;
    if (cached && cached.expires > Date.now()) {
      const awaitedParams = await Promise.resolve(
        (ctx as { params: { filename: string } | Promise<{ filename: string }> }).params
      );
      const inputName = awaitedParams.filename || "resume.pdf";
      const rawNameUnsafe = decodeURIComponent(inputName);
      const rawName = rawNameUnsafe.replace(/[\r\n]/g, "_").replace(/\//g, "_");
      const asciiFallback = rawName.replace(/[^\x20-\x7E]/g, "_");
      const utf8Star = `UTF-8''${encodeURIComponent(rawName)}`;
      // Ensure BodyInit is acceptable to TypeScript: pass ArrayBuffer instead of Uint8Array
      const body = new Uint8Array(cached.data).buffer;
      return new Response(body, {
        headers: {
          "content-type": "application/pdf",
          "content-disposition": `inline; filename=\"${asciiFallback}\"; filename*=${utf8Star}`,
          "cache-control": "no-store",
        },
      });
    }
    // If cache expired or missing, return 404, prompt user to regenerate
    return new Response(JSON.stringify({ error: "PDF cache expired. Please regenerate." }), {
      status: 404,
      headers: { "content-type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: (error instanceof Error ? error.message : String(error)) }), {
      status: 500,
      headers: { "content-type": "application/json" },
    });
  }
}
