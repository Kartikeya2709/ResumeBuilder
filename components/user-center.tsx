"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
// Avoid Radix Avatar/Checkbox to prevent extra deps; use basic elements
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Icon } from "@iconify/react"
import { useToast } from "@/hooks/use-toast"
import type { StoredResume } from "@/types/resume"
import { importFromMagicyanFile } from "@/lib/utils"
import { StorageError, createEntryFromData, deleteResumes, getAllResumes, loadDefaultTemplate, loadExampleTemplate } from "@/lib/storage"
import { createDefaultResumeData } from "@/lib/utils"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import ExportButton from "@/components/export-button"

type SortKey = "name" | "createdAt" | "updatedAt"
type SortDir = "asc" | "desc"

export default function UserCenter() {
  const router = useRouter()
  const { toast } = useToast()

  const [items, setItems] = useState<StoredResume[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [keyword, setKeyword] = useState("")
  const [sortKey, setSortKey] = useState<SortKey>("updatedAt")
  const [sortDir, setSortDir] = useState<SortDir>("desc")
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [importing, setImporting] = useState(false)

  const refresh = useCallback(() => {
    try {
      setItems(getAllResumes())
    } catch (e) {
      toast({ title: "Read failed", description: e instanceof Error ? e.message : "Cannot read local storage" })
    }
  }, [toast])

  useEffect(() => {
    refresh()
  }, [refresh])

  // Lightweight pre-fetch new/example templates to improve first screen speed when entering edit page
  useEffect(() => {
    // Ignore results, just trigger browser cache
    loadDefaultTemplate()
    loadExampleTemplate()
  }, [])

  const filteredSorted = useMemo(() => {
    const list = items.filter((it) =>
      !keyword.trim() || it.resumeData.title.toLowerCase().includes(keyword.trim().toLowerCase())
    )
    const sorted = [...list].sort((a, b) => {
      let va: string | number = ""
      let vb: string | number = ""
      if (sortKey === "name") {
        va = a.resumeData.title || ""
        vb = b.resumeData.title || ""
        return sortDir === "asc" ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va))
      }
      if (sortKey === "createdAt") {
        va = new Date(a.createdAt).getTime()
        vb = new Date(b.createdAt).getTime()
      } else {
        va = new Date(a.updatedAt).getTime()
        vb = new Date(b.updatedAt).getTime()
      }
      return sortDir === "asc" ? (va as number) - (vb as number) : (vb as number) - (va as number)
    })
    return sorted
  }, [items, keyword, sortKey, sortDir])

  const SortArrows = ({ field }: { field: SortKey }) => {
    const activeAsc = sortKey === field && sortDir === "asc"
    const activeDesc = sortKey === field && sortDir === "desc"
    return (
      <span className="inline-flex flex-col items-center justify-center ml-1 border rounded px-0.5 py-px text-[10px] leading-none">
        <Icon
          icon="mdi:triangle"
          className={`w-2.5 h-2.5 cursor-pointer ${activeAsc ? "text-blue-500" : "text-muted-foreground/50"}`}
          onClick={() => { setSortKey(field); setSortDir("asc") }}
        />
        <Icon
          icon="mdi:triangle-down"
          className={`w-2.5 h-2.5 cursor-pointer ${activeDesc ? "text-blue-500" : "text-muted-foreground/50"}`}
          onClick={() => { setSortKey(field); setSortDir("desc") }}
        />
      </span>
    )
  }

  const toggleSelect = (id: string, checked: boolean) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
  }

  const toggleSelectAll = (checked: boolean) => {
    if (checked) setSelected(new Set(items.map((i) => i.id)))
    else setSelected(new Set())
  }

  // Pre-load init data into sessionStorage then navigate, avoiding data "flash" on new page
  const prefetchAndOpenNew = async (type: "default" | "example") => {
    try {
      const tpl = type === "example" ? await loadExampleTemplate() : await loadDefaultTemplate()
      const data = tpl ?? createDefaultResumeData()
      if (typeof window !== "undefined") {
        try { sessionStorage.setItem("new-edit-initial-data", JSON.stringify(data)) } catch { }
      }
    } finally {
      router.push(`/edit/new`)
    }
  }

  const handleCreate = () => {
    void prefetchAndOpenNew("default")
  }

  const handleClone = (id: string) => {
    // Do not save immediately, carry cloneId to new edit page
    router.push(`/edit/new?clone=${encodeURIComponent(id)}`)
  }

  const handleImport: React.ChangeEventHandler<HTMLInputElement> = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      if (!file.name.endsWith(".json")) {
        toast({ title: "File format error", description: "Please select a .json format file", variant: "destructive" })
        return
      }
      if (file.size > 5 * 1024 * 1024) {
        toast({ title: "File too large", description: "File size cannot exceed 5MB", variant: "destructive" })
        return
      }
      setImporting(true)
      const content = await file.text()
      const data = importFromMagicyanFile(content)
      const entry = createEntryFromData(data)
      toast({ title: "Import successful", description: `Imported: ${entry.resumeData.title}` })
      refresh()
      // Do not auto-navigate; user can choose next action
    } catch (e: unknown) {
      if (e instanceof StorageError && e.code === "QUOTA_EXCEEDED") {
        toast({ title: "Insufficient storage space", description: "Please delete old resumes or export as JSON before clearing.", variant: "destructive" })
      } else {
        const message = e instanceof Error ? e.message : "File parsing or save failed"
        toast({ title: "Import failed", description: message, variant: "destructive" })
      }
    } finally {
      setImporting(false)
      event.target.value = ""
    }
  }

  const handleDelete = (ids: string[]) => {
    try {
      deleteResumes(ids)
      toast({ title: "Delete successful", description: `Deleted ${ids.length} resumes` })
      setSelected(new Set())
      refresh()
    } catch (e) {
      toast({ title: "Delete failed", description: e instanceof Error ? e.message : "Unknown error", variant: "destructive" })
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Unified hide file input, can be used in empty state too */}
      <input id="uc-import-file" type="file" accept=".json" className="hidden" onChange={handleImport} />

      {/* Top toolbar */}
      <div className="flex items-center justify-between gap-4 p-4">
        <div className="flex items-center gap-3">
          <Icon icon="mdi:account" className="w-6 h-6 text-primary" />
          <h1 className="text-lg font-semibold">My Resumes</h1>
          <Badge variant="secondary">{items.length}</Badge>
        </div>
        {items.length > 0 && (
          <div className="flex items-center gap-2">
            <Input
              placeholder="Search resume name"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              className="w-56"
            />
            {null}
            <Separator orientation="vertical" className="h-6" />
            <Button
              variant="default"
              className="gap-2"
              onClick={() => document.getElementById("uc-import-file")?.click()}
              disabled={importing}
            >
              <Icon icon="mdi:import" className="w-4 h-4" /> Import
            </Button>
            <Button onClick={handleCreate} className="gap-2">
              <Icon icon="mdi:plus" className="w-4 h-4" /> Create Resume
            </Button>
            <Button
              variant="destructive"
              className="gap-2"
              disabled={selected.size === 0}
              onClick={() => setConfirmOpen(true)}
            >
              <Icon icon="mdi:trash-can" className="w-4 h-4" /> Batch Delete
            </Button>
          </div>
        )}
      </div>

      <Separator />

      {/* List (table) */}
      <div className="p-4 space-y-3">
        {items.length > 0 && (
          <div className="flex items-center gap-3 px-2">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border"
              checked={selected.size > 0 && selected.size === items.length}
              onChange={(e) => toggleSelectAll(e.target.checked)}
            />
            <span className="text-sm text-muted-foreground">Selected {selected.size} items</span>
          </div>
        )}
        {filteredSorted.length === 0 ? (
          <div className="py-16">
            <div className="mx-auto max-w-xl text-center rounded-xl border bg-muted/30 p-10 shadow-sm">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                <Icon icon="mdi:file-document-edit" className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold">No Resumes</h3>
              <div className="mt-2 inline-flex flex-col items-stretch">
                <p className="text-sm text-muted-foreground">Click "Create Resume" to start, or import existing data from a JSON file and continue editing</p>
                <div className="mt-6 flex items-center justify-between">
                  <Button onClick={handleCreate} className="gap-2 shrink-0">
                    <Icon icon="mdi:plus" className="w-4 h-4" /> Create Resume
                  </Button>
                  <Button
                    variant="outline"
                    className="gap-2 shrink-0"
                    onClick={() => document.getElementById("uc-import-file")?.click()}
                    disabled={importing}
                  >
                    <Icon icon="mdi:import" className="w-4 h-4" /> Import
                  </Button>
                  <Button
                    variant="outline"
                    className="gap-2 shrink-0"
                    onClick={() => prefetchAndOpenNew("example")}
                  >
                    <Icon icon="mdi:lightbulb-on" className="w-4 h-4" /> Example
                  </Button>
                  <Button
                    variant="outline"
                    className="gap-2 shrink-0"
                    onClick={() => window.open("https://github.com/wzdnzd/resume", "_blank", "noopener,noreferrer")}
                  >
                    <Icon icon="mdi:github" className="w-4 h-4" /> GitHub
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10"></TableHead>
                <TableHead className="text-center">ID</TableHead>
                <TableHead className="text-center">Avatar</TableHead>
                <TableHead>
                  <div className="flex items-center justify-start">Name <SortArrows field="name" /></div>
                </TableHead>
                <TableHead className="text-center">
                  <div className="flex items-center justify-center">Created <SortArrows field="createdAt" /></div>
                </TableHead>
                <TableHead className="text-center">
                  <div className="flex items-center justify-center">Updated <SortArrows field="updatedAt" /></div>
                </TableHead>
                <TableHead className="text-center w-[360px]">
                  <div className="flex items-center justify-center">Actions</div>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSorted.map((it) => (
                <TableRow key={it.id}>
                  <TableCell>
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border"
                      checked={selected.has(it.id)}
                      onChange={(e) => toggleSelect(it.id, e.target.checked)}
                    />
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground text-center">{it.id.slice(0, 8)}</TableCell>
                  <TableCell className="text-center">
                    <div className="h-10 w-10 rounded-full overflow-hidden bg-muted flex items-center justify-center mx-auto">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={it.resumeData.avatar || "/not-set.png"}
                        alt={it.resumeData.title}
                        className="h-full w-full object-cover"
                        onError={(ev) => { (ev.currentTarget as HTMLImageElement).src = "/default-avatar.jpg" }}
                      />
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">{it.resumeData.title || "Untitled"}</TableCell>
                  <TableCell className="text-xs text-center">{new Date(it.createdAt).toLocaleString()}</TableCell>
                  <TableCell className="text-xs text-center">{new Date(it.updatedAt).toLocaleString()}</TableCell>
                  <TableCell className="text-right w-[360px]">
                    <div className="flex items-center gap-2 justify-end">
                      <Button variant="ghost" className="gap-2" onClick={() => router.push(`/view/${it.id}`)}>
                        <Icon icon="mdi:eye" className="w-4 h-4" /> View
                      </Button>
                      <ExportButton
                        resumeData={it.resumeData}
                        variant="ghost"
                      />
                      <Button variant="ghost" className="gap-2" onClick={() => router.push(`/edit/${it.id}`)}>
                        <Icon icon="mdi:pencil" className="w-4 h-4" /> Edit
                      </Button>
                      <Button variant="ghost" className="gap-2" onClick={() => handleClone(it.id)}>
                        <Icon icon="mdi:content-copy" className="w-4 h-4" /> Clone
                      </Button>
                      <Button
                        variant="ghost"
                        className="gap-2 hover:bg-destructive hover:text-white"
                        onClick={() => { setSelected(new Set([it.id])); setConfirmOpen(true) }}
                      >
                        <Icon icon="mdi:delete" className="w-4 h-4" /> Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Delete confirmation */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm delete selected resumes?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. It is recommended to export important resume data as JSON files first.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                handleDelete(Array.from(selected))
                setConfirmOpen(false)
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
