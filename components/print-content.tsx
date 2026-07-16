"use client";

import React, { useState } from "react";
import type { ResumeData } from "@/types/resume";
import ResumePreview from "@/components/resume-preview";

export default function PrintContent({ initialData, autoPrint = false }: { initialData?: ResumeData | null; autoPrint?: boolean }) {
  // Avoid setState synchronization in effect: use lazy initialization to restore from sessionStorage
  const [resumeData] = useState<ResumeData | null>(() => {
    if (initialData) return initialData;
    if (typeof window !== "undefined") {
      try {
        const s = sessionStorage.getItem("resumeData");
        if (s) return JSON.parse(s) as ResumeData;
      } catch { }
    }
    return null;
  });

  // Auto print once when requested and data is ready
  React.useEffect(() => {
    let done = false;
    const run = async () => {
      if (!autoPrint || !resumeData || done) return;
      done = true;
      try {
        const anyDoc = document as unknown as { fonts?: { ready?: Promise<unknown> } };
        if (anyDoc.fonts?.ready) await anyDoc.fonts.ready;
      } catch { }
      // small delay to ensure layout settles
      setTimeout(() => {
        try { window.print(); } catch { }
      }, 30);
    };
    run();
    return () => { done = true; };
  }, [autoPrint, resumeData]);

  return (
    <div className="pdf-preview-mode">
      {resumeData ? (
        <ResumePreview resumeData={resumeData} />
      ) : (
        <div className="resume-content p-8">
          <h1 className="text-xl font-bold mb-4">Cannot load resume data</h1>
          <p className="text-muted-foreground">Please access this page via the backend generation API or with the data parameter.</p>
        </div>
      )}
    </div>
  );
}
