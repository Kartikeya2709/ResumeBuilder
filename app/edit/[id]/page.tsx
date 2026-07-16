"use client"

import { use, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import ResumeBuilder from "@/components/resume-builder"
import { Button } from "@/components/ui/button"
import { Icon } from "@iconify/react"
import type { ResumeData, StoredResume } from "@/types/resume"
import { getResumeById, updateEntryData, StorageError } from "@/lib/storage"
import { useToast } from "@/hooks/use-toast"

export default function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { toast } = useToast()
  const [, setCurrentData] = useState<ResumeData | null>(null)

  const entry = useMemo<StoredResume | null>(() => getResumeById(id), [id])

  const handleSave = async (data: ResumeData) => {
    try {
      const updated = updateEntryData(id, data)
      toast({ title: "Saved successfully", description: new Date(updated.updatedAt).toLocaleString() })
    } catch (e: unknown) {
      if (e instanceof StorageError && e.code === "QUOTA_EXCEEDED") {
        toast({
          title: "Save failed: Insufficient storage space",
          description: "Please delete some old resumes, or export as JSON file and clear storage.",
          variant: "destructive",
        })
      } else {
        const message = e instanceof Error ? e.message : "Unknown error"
        toast({ title: "Save failed", description: message, variant: "destructive" })
      }
    }
  }

  if (!entry) {
    return (
      <main className="min-h-screen bg-background p-6">
        <div className="flex items-center gap-3">
          <Button variant="outline" className="gap-2 bg-transparent" onClick={() => router.push("/")}>
            <Icon icon="mdi:arrow-left" className="w-4 h-4" /> Back
          </Button>
          <span className="text-sm text-destructive">Resume not found</span>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-background">
      <ResumeBuilder
        initialData={entry.resumeData}
        onChange={setCurrentData}
        onBack={() => router.push("/")}
        onSave={(data) => handleSave(data)}
      />
    </main>
  )
}
