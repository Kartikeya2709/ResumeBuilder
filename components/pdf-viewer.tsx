"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ResumeData } from "@/types/resume";
import { generatePdfFilename } from "@/lib/utils";
import ResumePreview from "./resume-preview";
import PdfLoading from "@/components/pdf-loading";


const FORCE_PRINT = process.env.NEXT_PUBLIC_FORCE_PRINT === "true";
const FORCE_SERVER = process.env.NEXT_PUBLIC_FORCE_SERVER_PDF === "true";

async function fetchWithTimeout(input: RequestInfo, init?: RequestInit & { timeout?: number }) {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), init?.timeout ?? 3000);
  try {
    const res = await fetch(input, { ...init, signal: controller.signal });
    return res;
  } finally {
    clearTimeout(t);
  }
}

async function checkServerPdfAvailable(): Promise<boolean> {
  try {
    const res = await fetchWithTimeout("/api/pdf/health", { method: "GET", timeout: 3000, cache: "no-store" });
    if (!res.ok) return false;
    const data = await res.json().catch(() => ({}));
    return !!data.ok;
  } catch {
    return false;
  }
}

async function generateServerPdf(resumeData: ResumeData): Promise<Blob> {
  const filename = generatePdfFilename(resumeData.title || "");
  const res = await fetch(`/api/pdf/${filename}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ resumeData }),
  });
  if (!res.ok) {
    // Try to surface server-side error details
    const ct = res.headers.get("content-type") || "";
    let detail = "";
    try {
      if (ct.includes("application/json")) {
        const j = await res.json();
        detail = j?.error ? String(j.error) : JSON.stringify(j);
      } else {
        detail = await res.text();
      }
    } catch { }
    throw new Error(`Failed to generate PDF (${res.status}). ${detail}`);
  }
  return await res.blob();
}

export type Mode = "loading" | "server" | "fallback";

function normalizeResumeDataForAvatar(resumeData: ResumeData): ResumeData {
  const section = resumeData.personalInfoSection;
  if (!section || section.avatarType !== "idPhoto") return resumeData;
  if (section.avatarShape === "square") return resumeData;
  return {
    ...resumeData,
    personalInfoSection: {
      ...section,
      avatarShape: "square",
    },
  };
}

export function PDFViewer({
  resumeData,
  onModeChange,
  renderNotice = "internal",
  serverFilename,
}: {
  resumeData: ResumeData;
  onModeChange?: (mode: Mode) => void;
  /**
   * internal: render fallback notice and print button within the component
   * external: the external container is responsible for rendering the notice (component no longer renders notice)
   */
  renderNotice?: "internal" | "external";
  /**
   * (Optional) Override the filename path fragment used by the server when generating PDF.
   * When the external container itself is at a semantic path like /pdf/preview/[filename],
   * passing the same name ensures the server-side URL filename is consistent.
   */
  serverFilename?: string;
}) {
  const [mode, setMode] = useState<Mode>("loading");
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const hasServerPdfRef = useRef(false);
  const normalizedResumeData = useMemo(
    () => normalizeResumeDataForAvatar(resumeData),
    [resumeData]
  );
  const resumeKey = useMemo(() => JSON.stringify(normalizedResumeData), [normalizedResumeData]);
  const genIdRef = useRef(0);

  useEffect(() => {
    let mounted = true;
    let urlToRevoke: string | null = null;
    const currentId = ++genIdRef.current;
    const run = async () => {
      if (FORCE_PRINT) {
        if (mounted) setMode("fallback");
        onModeChange?.("fallback");
        return;
      }
      // Try server mode first (if not force-printing).
      // To avoid frequent probing, use TTL cache; after TTL expires, re-probe.
      let available = FORCE_SERVER;
      if (!available) {
        try {
          const KEY = "serverPdfAvailable:v1";
          const raw = sessionStorage.getItem(KEY);
          const now = Date.now();
          const ttlMs = 30 * 1000; // 30 seconds
          let cachedOk: boolean | null = null;
          if (raw) {
            try {
              const rec = JSON.parse(raw) as { value: boolean; expires: number };
              if (rec && typeof rec.expires === 'number' && rec.expires > now) {
                cachedOk = !!rec.value;
              } else {
                sessionStorage.removeItem(KEY);
              }
            } catch {
              sessionStorage.removeItem(KEY);
            }
          }
          if (cachedOk === null) {
            const ok = await checkServerPdfAvailable();
            sessionStorage.setItem(KEY, JSON.stringify({ value: ok, expires: now + ttlMs }));
            available = ok;
          } else {
            available = cachedOk;
          }
        } catch {
          // If cache error, probe directly once
          available = await checkServerPdfAvailable();
        }
      }

      if (!available) {
        if (mounted) setMode("fallback");
        onModeChange?.("fallback");
        return;
      }

      // In external container mode, directly POST and redirect to /api/pdf via form
      if (renderNotice === "external") {
        if (!mounted) return;
        setMode("server");
        onModeChange?.("server");
        // Delay one macro task to ensure spinner renders first
        setTimeout(() => {
          try {
            const form = document.createElement("form");
            form.method = "POST";
            const parsed: ResumeData = JSON.parse(resumeKey);
            const targetName = serverFilename || generatePdfFilename(parsed.title || "");
            form.action = `/api/pdf/${targetName}`;
            form.style.display = "none";
            const textarea = document.createElement("textarea");
            textarea.name = "resumeData";
            textarea.value = JSON.stringify(parsed);
            form.appendChild(textarea);
            document.body.appendChild(form);
            form.submit();
            // After submission, page will navigate to browser built-in PDF viewer
          } catch (e) {
            console.error(e);
          }
        }, 0);
        return;
      }

      try {
        const parsed: ResumeData = JSON.parse(resumeKey);
        const blob = await generateServerPdf(parsed);
        if (!mounted) return;
        if (genIdRef.current !== currentId) return; // stale
        const url = URL.createObjectURL(blob);
        urlToRevoke = url;
        setPdfUrl(url);
        setMode("server");
        onModeChange?.("server");
        hasServerPdfRef.current = true;
      } catch (e) {
        console.error(e);
        if (!mounted) return;
        if (genIdRef.current !== currentId) return; // stale
        setError(e instanceof Error ? e.message : String(e));
        if (!hasServerPdfRef.current) {
          setMode("fallback");
          onModeChange?.("fallback");
        }
      }
    };
    const t = setTimeout(run, 250); // small debounce to avoid thrash
    return () => {
      mounted = false;
      if (urlToRevoke) URL.revokeObjectURL(urlToRevoke);
      clearTimeout(t);
    };
  }, [resumeKey, onModeChange, renderNotice, serverFilename]);

  if (mode === "server") {
    if (renderNotice === "external") {
      // Already triggered navigation to browser built-in PDF viewer, show a lightweight transition state (visible for very short time)
      return <PdfLoading message="Opening browser PDF viewer..." />;
    }
    return (
      <object data={pdfUrl || undefined} type="application/pdf" width="100%" height="100%" style={{ border: "none" }}>
        <div className="p-6 text-center text-muted-foreground">
          Cannot embed preview, please download to view.
        </div>
      </object>
    );
  }

  if (mode === "loading") {
    return <PdfLoading />;
  }

  // Fallback to WYSIWYG HTML preview + print instructions
  return (
    <div className="w-full h-full pdf-fallback-container">
      {renderNotice === "internal" && (
        <div className="no-print p-3 border-b bg-white">
          <div className="text-sm text-muted-foreground">
            {error ? (
              <span>Server generation failed, switched to browser print. {error}</span>
            ) : (
              <span>Server unavailable, switched to browser print.</span>
            )}
            <span className="ml-2 text-foreground">In the print dialog: turn off "Headers and footers", check "Background graphics".</span>
            <button
              onClick={() => {
                try {
                  const url = new URL('/print', window.location.origin);
                  url.searchParams.set('auto', '1');
                  window.open(url.toString(), '_blank', 'noopener,noreferrer');
                } catch {
                  // fallback to same-tab navigation
                  try { window.location.href = '/print?auto=1'; } catch { }
                }
              }}
              className="ml-3 inline-flex items-center px-3 py-1.5 rounded bg-primary text-primary-foreground text-sm"
            >
              Open Clean Print Page
            </button>
          </div>
        </div>
      )}
      <div className="pdf-preview-mode">
        <ResumePreview resumeData={normalizedResumeData} />
      </div>
    </div>
  );
}

export function PDFDownloadLink({
  resumeData,
  fileName = "resume.pdf",
  children,
}: {
  resumeData: ResumeData;
  fileName?: string;
  children: React.ReactNode;
}) {
  const [loading, setLoading] = useState(false);

  const handleClick = useCallback(async (e: React.MouseEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    const normalized = normalizeResumeDataForAvatar(resumeData);
    try {
      const available = FORCE_PRINT ? false : await checkServerPdfAvailable();
      if (!available) {
        alert("Server-side generation unavailable, please use 'Print/Save as PDF', and turn off headers/footers and check background graphics in the dialog.");
        return;
      }
      const blob = await generateServerPdf(normalized);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);
      alert("Failed to generate PDF, please try again later or use browser print.");
    } finally {
      setLoading(false);
    }
  }, [resumeData, fileName, loading]);

  if (React.isValidElement(children)) {
    const child = children as React.ReactElement<{ onClick?: (e: React.MouseEvent) => void; disabled?: boolean }>;
    return React.cloneElement(child, {
      onClick: handleClick,
      disabled: loading || child.props.disabled,
    });
  }
  return (
    <a href="#" onClick={handleClick}>
      {loading ? "Generating PDF..." : children || "Download PDF"}
    </a>
  );
}

export default PDFViewer;
