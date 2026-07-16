"use client"

import { Suspense, useMemo } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import ResumeBuilder from "@/components/resume-builder"
import type { ResumeData } from "@/types/resume"
import { createEntryFromData, StorageError, getResumeById } from "@/lib/storage"
import { useToast } from "@/hooks/use-toast"

export default function NewEditPage() {
  // Wrap with Suspense to satisfy useSearchParams requirement, fallback as null to avoid "Loading..."
  return (
    <Suspense fallback={null}>
      <NewEditPageContent />
    </Suspense>
  )
}

function NewEditPageContent() {
  const router = useRouter()
  const search = useSearchParams()
  const { toast } = useToast()

  const cloneId = search.get("clone")
  const useExample = search.get("example") === "1" || search.get("example") === "true"

  // Restore user center preloaded data from sessionStorage
  const prefetchedData: ResumeData | undefined = useMemo(() => {
    if (typeof window === "undefined") return undefined
    try {
      const raw = sessionStorage.getItem("new-edit-initial-data")
      if (!raw) return undefined
      const parsed = JSON.parse(raw) as ResumeData
      sessionStorage.removeItem("new-edit-initial-data")
      return parsed
    } catch {
      return undefined
    }
  }, [])

  // Synchronously derive clone data; returns undefined during SSR, client first frame gets it
  const clonedData: ResumeData | undefined = useMemo(() => {
    if (!cloneId) return undefined
    if (typeof window === "undefined") return undefined
    const entry = getResumeById(cloneId)
    return entry ? { ...entry.resumeData } : undefined
  }, [cloneId])

  const handleSave = async (current: ResumeData) => {
    try {
      const entry = createEntryFromData(current)
      toast({ title: "Saved successfully", description: `Created: ${entry.resumeData.title}` })
      router.replace(`/edit/${entry.id}`)
    } catch (e: unknown) {
      if (e instanceof StorageError && e.code === "QUOTA_EXCEEDED") {
        toast({
          title: "Save failed: Insufficient storage space",
          description: "Please delete some old resumes, or export as JSON and clear storage.",
          variant: "destructive",
        })
      } else {
        const message = e instanceof Error ? e.message : "Unknown error"
        toast({ title: "Save failed", description: message, variant: "destructive" })
      }
    }
  }

  return (
    <main className="min-h-screen bg-background">
      <ResumeBuilder
        // Priority: clone data > preloaded data
        initialData={clonedData ?? prefetchedData}
        template={useExample ? "example" : "default"}
        onBack={() => router.push("/")}
        onSave={(d) => handleSave(d)}
      />
    </main>
  )
}
