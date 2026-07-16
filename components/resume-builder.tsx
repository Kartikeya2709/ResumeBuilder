"use client"

import type React from "react"

import { useState, useEffect, useCallback, memo } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { Icon } from "@iconify/react"
import type { ResumeData, EditorState } from "@/types/resume"
import { createDefaultResumeData } from "@/lib/utils"
import { loadDefaultTemplate, loadExampleTemplate } from "@/lib/storage"
import ResumePreview from "./resume-preview"
import PersonalInfoEditor from "./personal-info-editor"
import JobIntentionEditor from "./job-intention-editor"
import ModuleEditor from "./module-editor"
import ExportButton from "./export-button"

type ViewMode = "both" | "edit-only" | "preview-only"

const ViewModeSelector = memo(
  ({
    viewMode,
    onViewModeChange,
  }: {
    viewMode: ViewMode
    onViewModeChange: (mode: ViewMode) => void
  }) => {
    const modes = [
      { key: "both" as ViewMode, label: "Edit + Preview", icon: "mdi:view-split-vertical" },
      { key: "edit-only" as ViewMode, label: "Edit Only", icon: "mdi:pencil" },
      { key: "preview-only" as ViewMode, label: "Preview Only", icon: "mdi:eye" },
    ]

    return (
      <div className="relative inline-flex bg-muted rounded-lg p-1">
        {modes.map((mode) => (
          <button
            key={mode.key}
            onClick={() => onViewModeChange(mode.key)}
            className={`
            relative px-3 py-1.5 text-sm font-medium rounded-md transition-all duration-200
            flex items-center gap-2 min-w-[100px] justify-center
            ${viewMode === mode.key
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
              }
          `}
          >
            <Icon icon={mode.icon} className="w-4 h-4" />
            <span className="hidden sm:inline">{mode.label}</span>
          </button>
        ))}
      </div>
    )
  },
)

ViewModeSelector.displayName = "ViewModeSelector"

/**
 * Resume builder main component
 */
export default function ResumeBuilder({ initialData, template = "default", onChange, onSave, onBack }: { initialData?: ResumeData; template?: "default" | "example"; onChange?: (data: ResumeData) => void; onSave?: (data: ResumeData) => void; onBack?: () => void }) {
  const [editorState, setEditorState] = useState<EditorState>({
    resumeData: initialData ?? createDefaultResumeData(),
    isEditing: true,
    showPreview: true,
  })

  const [viewMode, setViewMode] = useState<ViewMode>("both")

  useEffect(() => {
    if (initialData) return
    const loadTemplate = async () => {
      const tpl = template === "example" ? await loadExampleTemplate() : await loadDefaultTemplate()
      if (!tpl) return
      setEditorState((prev) => ({
        ...prev,
        resumeData: tpl,
      }))
    }
    loadTemplate()
  }, [initialData, template])

  // initialData is only used for initial value; avoid syncing setState in effect to prevent cascading renders
  const handleViewModeChange = useCallback((mode: ViewMode) => {
    setViewMode(mode)
  }, [])

  const updateResumeData = useCallback((updates: Partial<ResumeData>) => {
    setEditorState((prev) => ({
      ...prev,
      resumeData: {
        ...prev.resumeData,
        ...updates,
        updatedAt: new Date().toISOString(),
      },
    }))
  }, [])

  // Notify parent component of changes at commit stage, avoid updating parent during render
  useEffect(() => {
    onChange?.(editorState.resumeData)
  }, [editorState.resumeData, onChange])

  return (
    <div className="resume-editor">
      {/* Toolbar */}
      <div className="editor-toolbar">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Icon icon="mdi:file-document-edit" className="w-6 h-6 text-primary" />
            <h1 className="text-lg font-semibold">Resume Editor</h1>
          </div>
          <Badge variant="secondary" className="text-xs">
            {editorState.resumeData.title}
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          {/* Back button placed to the left of view mode switch */}
          {onBack ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onBack?.()}
              className="gap-2 bg-transparent"
            >
              <Icon icon="mdi:arrow-left" className="w-4 h-4" />
              Back
            </Button>
          ) : null}

          <Separator orientation="vertical" className="h-6" />

          <ViewModeSelector viewMode={viewMode} onViewModeChange={handleViewModeChange} />

          {/* Save */}
          {onSave ? (
            <Button
              size="sm"
              onClick={() => onSave?.(editorState.resumeData)}
              className="gap-2 bg-green-600 hover:bg-green-700 text-white"
            >
              <Icon icon="mdi:content-save" className="w-4 h-4" />
              Save
            </Button>
          ) : null}

          {/* Export */}
          <ExportButton
            resumeData={editorState.resumeData}
            size="sm"
          />
        </div>
      </div>

      {/* Main content area */}
      <div className="editor-content">
        {/* Edit panel */}
        {(viewMode === "both" || viewMode === "edit-only") && (
          <div className={`editor-panel ${viewMode === "edit-only" ? "w-full" : ""}`}>
            <div className="p-6 space-y-6">
              {/* Resume title editing */}
              <Card className="p-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon icon="mdi:format-title" className="w-5 h-5 text-primary" />
                      <h2 className="font-medium">Resume Title</h2>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateResumeData({ centerTitle: !editorState.resumeData.centerTitle })}
                      className="gap-2 bg-transparent"
                    >
                      <Icon icon={editorState.resumeData.centerTitle ? "mdi:format-align-center" : "mdi:format-align-left"} className="w-4 h-4" />
                      {editorState.resumeData.centerTitle ? "Center Aligned" : "Left Aligned"}
                    </Button>
                  </div>
                  <Input
                    value={editorState.resumeData.title}
                    onChange={(e) => updateResumeData({ title: e.target.value })}
                    placeholder="Enter resume title or name"
                    className="text-lg font-medium"
                  />
                </div>
              </Card>

              {/* Job intention editing */}
              <JobIntentionEditor
                jobIntentionSection={editorState.resumeData.jobIntentionSection}
                onUpdate={(jobIntentionSection) => updateResumeData({ jobIntentionSection })}
              />

              {/* Personal info editing */}
              <PersonalInfoEditor
                personalInfoSection={editorState.resumeData.personalInfoSection}
                avatar={editorState.resumeData.avatar}
                onUpdate={(personalInfoSection, avatar) => {
                  const updates: Partial<ResumeData> = { personalInfoSection }
                  if (avatar !== undefined) updates.avatar = avatar
                  updateResumeData(updates)
                }}
              />

              {/* Resume module editing */}
              <ModuleEditor
                modules={editorState.resumeData.modules}
                onUpdate={(modules) => updateResumeData({ modules })}
              />
            </div>
          </div>
        )}

        {/* Preview panel */}
        {(viewMode === "both" || viewMode === "preview-only") && (
          <div className={`preview-panel ${viewMode === "preview-only" ? "w-full" : ""}`}>
            <ResumePreview resumeData={editorState.resumeData} />
          </div>
        )}
      </div>
    </div>
  )
}
