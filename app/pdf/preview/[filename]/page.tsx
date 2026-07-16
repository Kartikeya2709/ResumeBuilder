"use client"

import { useEffect, useState } from "react"
import dynamic from "next/dynamic"
import PdfLoading from "@/components/pdf-loading"
import type { ResumeData } from "@/types/resume"
import { Button } from "@/components/ui/button"
import { Icon } from "@iconify/react"

// Dynamically import PDF component, disable SSR
const DynamicPDFViewer = dynamic(
  () => import("@/components/pdf-viewer").then((mod) => mod.PDFViewer),
  { ssr: false, loading: () => <PdfLoading /> }
)

function PDFPreviewContent() {
  // Keep null on first screen render to avoid SSR/CSR tag inconsistency from reading sessionStorage
  const [resumeData, setResumeData] = useState<ResumeData | null>(null)
  const [fallback, setFallback] = useState(false)
  // Derived from location to avoid setState in effect
  const serverFilename = typeof window !== 'undefined'
    ? (window.location.pathname || '').split('/').filter(Boolean).pop()
    : undefined

  // Wire postMessage handshake once
  useEffect(() => {
    // 1) Restore data from sessionStorage after first mount, ensuring consistency with server tags
    try {
      const cached = sessionStorage.getItem('resumeData')
      if (cached) {
        const parsed: ResumeData = JSON.parse(cached)
        if (typeof queueMicrotask === 'function') {
          queueMicrotask(() => setResumeData(parsed))
        } else {
          setTimeout(() => setResumeData(parsed), 0)
        }
      }
    } catch { }

    const handleMessage = (event: MessageEvent) => {
      const payload = (event as unknown as { data?: { type?: string; data?: ResumeData } }).data;
      if (payload?.type === 'resumeData' && payload.data) {
        setResumeData(payload.data);
        try { sessionStorage.setItem('resumeData', JSON.stringify(payload.data)); } catch { }
      }
    };
    window.addEventListener('message', handleMessage);
    if (window.opener) {
      window.opener.postMessage({ type: 'ready' }, '*');
    }
    return () => window.removeEventListener('message', handleMessage);
  }, [])

  // When in fallback (browser print) mode, intercept Ctrl/Cmd+P, navigate to clean print page,
  // which waits for fonts to be ready before auto-triggering print, avoiding line height changes from font replacement.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'p' || e.key === 'P')) {
        if (fallback) {
          e.preventDefault();
          try {
            const url = new URL('/print', window.location.origin);
            url.searchParams.set('auto', '1');
            window.open(url.toString(), '_blank', 'noopener,noreferrer');
          } catch {
            try { window.location.href = '/print?auto=1'; } catch { }
          }
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fallback]);

  // Show "Generating PDF..." waiting view before data is ready, to avoid blank page
  if (!resumeData) return <PdfLoading fullScreen />

  return (
    <div className="pdf-preview-page-root flex flex-col h-screen overflow-hidden print:h-auto print:overflow-visible">
      {fallback && (
        <div className="flex items-center justify-between p-4 border-b no-print print:hidden">
          <div className="flex items-baseline gap-3">
            <h1 className="text-xl font-bold">PDF Preview</h1>
            <div className="flex items-baseline gap-1 text-xs text-muted-foreground">
              <Icon icon="mdi:alert-circle" className="w-3.5 h-3.5 text-amber-600" />
              <span>Server unavailable, switched to browser print. In the print dialog, turn off "Headers and footers", check "Background graphics".</span>
              <Button size="sm" className="ml-2 h-6 px-2 py-1 text-xs" onClick={() => window.print()}>
                Print/Save as PDF
              </Button>
            </div>
          </div>
        </div>
      )}
      <div className="flex-1 overflow-hidden flex print:overflow-visible print:h-auto">
        <div className="w-full h-full print:h-auto">
          <DynamicPDFViewer
            resumeData={resumeData}
            renderNotice="external"
            serverFilename={serverFilename}
            onModeChange={(m) => setFallback(m === "fallback")}
          />
        </div>
      </div>
    </div>
  )
}

export default function PDFPreviewPage() {
  // Render content directly, do not use Suspense fallback to avoid "Loading..." intermediate state
  return <PDFPreviewContent />
}
