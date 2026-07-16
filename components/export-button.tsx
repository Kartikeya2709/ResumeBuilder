"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@iconify/react";
import type { ResumeData } from "@/types/resume";
import { generatePdfFilename, exportToMagicyanFile, downloadFile, cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import type { Options as HtmlToImageOptions } from "html-to-image/lib/types";

interface ExportButtonProps {
  resumeData: ResumeData;
  variant?: "default" | "outline" | "ghost" | "destructive" | "secondary" | "link";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
  showImageOptions?: boolean; // Can be disabled when no preview panel is available
}

export function ExportButton({
  resumeData,
  variant = "default",
  size = "default",
  className,
  showImageOptions = true,
}: ExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  // Find an available preview node for export on the current page; if none exists, temporarily render an offscreen preview
  const ensurePreviewForExport = async (): Promise<{ sourceEl: HTMLElement; cleanup: () => void }> => {
    const existing = document.querySelector(".resume-preview") as HTMLElement | null;
    if (existing) {
      return { sourceEl: existing, cleanup: () => { } };
    }

    // Dynamically mount an offscreen preview to support image export
    const host = document.createElement("div");
    host.style.position = "fixed";
    host.style.left = "-10000px";
    host.style.top = "-10000px";
    host.style.opacity = "0";
    host.style.pointerEvents = "none";
    host.className = "pdf-preview-mode"; // Use PDF preview size for crisp export
    document.body.appendChild(host);

    const [{ createRoot }, { default: ResumePreview }] = await Promise.all([
      import("react-dom/client"),
      import("./resume-preview"),
    ]);

    const root = createRoot(host);
    root.render(React.createElement(ResumePreview, { resumeData }));

    // Wait for render and layout to take effect
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));
    const source = host.querySelector(".resume-preview") as HTMLElement | null;
    if (!source) {
      root.unmount();
      host.remove();
      throw new Error("Cannot generate preview content for export");
    }

    const cleanup = () => {
      try { root.unmount(); } catch { }
      if (host.parentNode) host.parentNode.removeChild(host);
    };
    return { sourceEl: source, cleanup };
  };

  const exportAsImage = async (format: "png" | "jpg" | "webp" | "svg") => {
    setIsExporting(true);

    try {
      const { sourceEl: resumeElement, cleanup: cleanupPreview } = await ensurePreviewForExport();

      // To avoid canvas pollution from cross-origin images, use a cloned node when exporting and load remote images through a same-origin proxy
      const { nodeForExport, cleanup } = await prepareNodeForExport(resumeElement);
      try {
        if (format === "svg") {
          await exportAsSVG(nodeForExport);
          return;
        }

        // Dynamically import html-to-image
        const htmlToImage = await import("html-to-image");

        // Choose the corresponding method based on format
        let dataUrl: string;
        const options: HtmlToImageOptions = {
          quality: format === "jpg" ? 0.95 : 1,
          pixelRatio: 2, // Improve clarity
          backgroundColor: "#ffffff",
          cacheBust: true,
          imagePlaceholder:
            // 1x1 transparent pixel, used as placeholder if image fails to load, to avoid throwing errors
            "data:image/gif;base64,R0lGODlhAQABAIABAP///wAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==",
          // Disable font embedding to avoid html-to-image calling trim on undefined when parsing fonts
          skipFonts: true,
        };

        switch (format) {
          case "png":
            dataUrl = await htmlToImage.toPng(nodeForExport, options);
            break;
          case "jpg":
            dataUrl = await htmlToImage.toJpeg(nodeForExport, options);
            break;
          case "webp":
            // html-to-image has no direct toWebp method, use toBlob then convert
            const blob = await htmlToImage.toBlob(nodeForExport, options);
            if (!blob) throw new Error("Failed to generate WEBP");
            // Browser supports canvas to webp: convert PNG/JPEG Blob to webp
            // If not supported, keep original blob type
            const webpUrl = await convertBlobToFormat(blob, "image/webp");
            dataUrl = webpUrl ?? URL.createObjectURL(blob);
            break;
          default:
            throw new Error("Unsupported format");
        }

        // Download image
        const link = document.createElement("a");
        link.href = dataUrl;
        link.download = generatePdfFilename(resumeData.title).replace(
          ".pdf",
          `.${format}`
        );
        link.click();

        // Clean up URL (if blob URL)
        if (dataUrl.startsWith("blob:")) {
          URL.revokeObjectURL(dataUrl);
        }
      } finally {
        // Remove cloned node created for export
        cleanup();
        // If offscreen preview was used, clean it up
        cleanupPreview();
      }

      toast({
        title: "Export successful",
        description: `Resume exported as ${format.toUpperCase()} format`,
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : JSON.stringify(e || {});
      console.error("Failed to export image:", msg);
      toast({
        title: "Export failed",
        description: `Error occurred while exporting image: ${msg}`,
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const exportAsSVG = async (element: HTMLElement) => {
    try {
      // Use html-to-image's toSvg method
      const htmlToImage = await import("html-to-image");

      const dataUrl = await htmlToImage.toSvg(element, {
        backgroundColor: "#ffffff",
        pixelRatio: 2,
        cacheBust: true,
        imagePlaceholder:
          "data:image/gif;base64,R0lGODlhAQABAIABAP///wAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==",
        // Also disable font embedding during SVG export to work around html-to-image font parsing bug
        skipFonts: true,
      } as HtmlToImageOptions);

      // Download SVG
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = generatePdfFilename(resumeData.title).replace(
        ".pdf",
        ".svg"
      );
      link.click();

      toast({
        title: "Export successful",
        description: "Resume exported as SVG format",
      });
    } catch (error) {
      console.error("Failed to export SVG:", error);
      throw error;
    }
  };

  // Clone node to offscreen container and change potential cross-origin images to same-origin proxy loading
  async function prepareNodeForExport(source: HTMLElement): Promise<{ nodeForExport: HTMLElement; cleanup: () => void }> {
    const clone = source.cloneNode(true) as HTMLElement;
    const container = document.createElement("div");
    container.style.position = "fixed";
    container.style.left = "-10000px";
    container.style.top = "-10000px";
    container.style.opacity = "0";
    container.style.pointerEvents = "none";
    // Fixed width and height to avoid reflow causing size changes in offscreen container
    const rect = source.getBoundingClientRect();
    clone.style.width = `${rect.width}px`;
    clone.style.height = `${rect.height}px`;
    container.appendChild(clone);
    document.body.appendChild(container);

    const imgs = Array.from(clone.querySelectorAll<HTMLImageElement>("img"));
    const originalSrc: Array<{ el: HTMLImageElement; src: string }> = [];

    const sameOrigin = (url: string) => {
      try {
        const u = new URL(url, window.location.href);
        return u.origin === window.location.origin;
      } catch { return true; }
    };

    // Switch remote images to same-origin proxy to avoid canvas pollution
    for (const img of imgs) {
      const src = img.getAttribute("src") || "";
      if (!src || src.startsWith("data:") || src.startsWith("blob:")) continue;
      if (!/^https?:\/\//i.test(src)) continue;
      if (sameOrigin(src)) continue;
      originalSrc.push({ el: img, src });
      const proxied = `/api/image-proxy?url=${encodeURIComponent(src)}`;
      img.setAttribute("src", proxied);
      img.removeAttribute("crossorigin");
    }

    // Wait for images to load, max 5 seconds
    await waitForImages(imgs, 5000);

    const cleanup = () => {
      // No need to restore clone's src, as it will be entirely removed
      if (container.parentNode) container.parentNode.removeChild(container);
    };
    return { nodeForExport: clone, cleanup };
  }

  function waitForImages(images: HTMLImageElement[], timeout = 5000) {
    const pending = images.filter((img) => !img.complete || img.naturalWidth === 0);
    if (pending.length === 0) return Promise.resolve();
    return new Promise<void>((resolve) => {
      let done = false;
      const finish = () => { if (!done) { done = true; resolve(); } };
      const t = window.setTimeout(finish, timeout);
      let remaining = pending.length;
      const onLoad = () => {
        remaining -= 1;
        if (remaining <= 0) { window.clearTimeout(t); finish(); }
      };
      for (const img of pending) {
        img.addEventListener("load", onLoad, { once: true });
        img.addEventListener("error", onLoad, { once: true });
      }
    });
  }

  async function convertBlobToFormat(blob: Blob, mime: string): Promise<string | null> {
    try {
      if (!("createImageBitmap" in window)) return null;
      const bmp = await createImageBitmap(blob);
      const canvas = document.createElement("canvas");
      canvas.width = bmp.width;
      canvas.height = bmp.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.drawImage(bmp, 0, 0);
      const dataUrl = canvas.toDataURL(mime);
      try { bmp.close(); } catch { }
      return dataUrl && dataUrl.startsWith("data:") ? dataUrl : null;
    } catch {
      return null;
    }
  }

  const exportAsPDF = () => {
    const filename = generatePdfFilename(resumeData.title || "");
    const childWindow = window.open(`/pdf/preview/${filename}`, '_blank');
    if (!childWindow) {
      console.error('Failed to open popup window');
      toast({
        title: "Export failed",
        description: "Cannot open PDF preview window, please check browser popup settings",
        variant: "destructive",
      });
      return;
    }

    const handleMessage = (event: MessageEvent) => {
      if (event.source === childWindow && event.data.type === 'ready') {
        childWindow.postMessage({ type: 'resumeData', data: resumeData }, '*');
        window.removeEventListener('message', handleMessage);
      }
    };

    window.addEventListener('message', handleMessage);

    // Set timeout, if child window is not ready
    setTimeout(() => {
      window.removeEventListener('message', handleMessage);
    }, 5000); // 5 second timeout
  };

  const exportAsJSON = () => {
    try {
      const fileContent = exportToMagicyanFile(resumeData);
      const filename = generatePdfFilename(resumeData.title || "").replace(".pdf", ".json");
      downloadFile(fileContent, filename, "application/json");
      toast({
        title: "Export successful",
        description: `Resume exported as JSON format`,
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : JSON.stringify(e || {});
      console.error("Failed to export JSON:", msg);
      toast({
        title: "Export failed",
        description: `Error occurred while exporting JSON: ${msg}`,
        variant: "destructive",
      });
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant={variant}
          size={size}
          disabled={isExporting}
          className={cn(
            "gap-2",
            className,
            variant === "default" ? "bg-green-600 hover:bg-green-700 text-white" : undefined
          )}
        >
          <Icon icon="mdi:download" className="w-4 h-4" />
          {isExporting ? "Exporting..." : "Export"}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={exportAsPDF}>
          <Icon icon="mdi:file-pdf-box" className="w-4 h-4 mr-2" />
          PDF Format
        </DropdownMenuItem>
        <DropdownMenuItem onClick={exportAsJSON}>
          <Icon icon="mdi:code-json" className="w-4 h-4 mr-2" />
          JSON Format
        </DropdownMenuItem>
        {showImageOptions && (
          <>
            <DropdownMenuItem onClick={() => exportAsImage("png")}>
              <Icon icon="mdi:file-image" className="w-4 h-4 mr-2" />
              PNG Format
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => exportAsImage("jpg")}>
              <Icon icon="mdi:file-jpg-box" className="w-4 h-4 mr-2" />
              JPG Format
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => exportAsImage("webp")}>
              <Icon icon="mdi:file-image" className="w-4 h-4 mr-2" />
              WEBP Format
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => exportAsImage("svg")}>
              <Icon icon="mdi:svg" className="w-4 h-4 mr-2" />
              SVG Format
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default ExportButton;
