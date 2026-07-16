import type { ResumeData, ResumeFile, ResumeModule, PersonalInfoItem, JobIntentionItem } from "@/types/resume"
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

// Tailwind className merge helper
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Generate default resume data
 */
export function createDefaultResumeData(): ResumeData {
  const now = new Date().toISOString()

  return {
    title: "My Resume",
    centerTitle: true,
    personalInfoSection: {
      personalInfo: [
        {
          id: "phone",
          label: "Phone",
          value: {
            content: "138xxxx8888",
            type: "text"
          },
          icon: "<path fill=\"currentColor\" d=\"M6.62 10.79c1.44 2.83 3.76 5.15 6.59 6.59l2.2-2.2c.28-.28.67-.36 1.02-.25c1.12.37 2.32.57 3.57.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57c.11.35.03.74-.25 1.02z\"/>",
          order: 0
        },
        {
          id: "email",
          label: "Email",
          value: {
            content: "example@email.com",
            type: "text"
          },
          icon: "<path fill=\"currentColor\" d=\"m20 8l-8 5l-8-5V6l8 5l8-5m0-2H4c-1.11 0-2 .89-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2\"/>",
          order: 1
        }
      ],
      showPersonalInfoLabels: false,
      avatarShape: 'circle',
      avatarType: 'default',
      layout: {
        mode: 'grid',
        itemsPerRow: 2
      }
    },
    jobIntentionSection: {
      items: [
        {
          id: "jii-1",
          label: "Work Experience",
          value: "3 years",
          order: 0,
          type: "workYears"
        },
        {
          id: "jii-2",
          label: "Job Intention",
          value: "Frontend Engineer",
          order: 1,
          type: "position"
        }
      ],
      enabled: true
    },
    modules: [
      {
        id: "education-1",
        title: "Education",
        icon: "<path fill=\"currentColor\" d=\"M12 3L1 9l11 6l9-4.91V17h2V9M5 13.18v4L12 21l7-3.82v-4L12 17z\"/>",
        order: 0,
        rows: [
          {
            id: "edu-row-1",
            columns: 3,
            elements: [
              {
                id: "edu-elem-1",
                content: {
                  type: "doc",
                  content: [
                    {
                      type: "paragraph",
                      content: [
                        {
                          type: "text",
                          text: "XX University"
                        }
                      ],
                      attrs: {
                        textAlign: "left"
                      }
                    }
                  ]
                },
                columnIndex: 0
              },
              {
                id: "edu-elem-2",
                content: {
                  type: "doc",
                  content: [
                    {
                      type: "paragraph",
                      content: [
                        {
                          type: "text",
                          text: "Computer Science and Technology"
                        }
                      ],
                      attrs: {
                        textAlign: "center"
                      }
                    }
                  ]
                },
                columnIndex: 1
              },
              {
                id: "edu-elem-3",
                content: {
                  type: "doc",
                  content: [
                    {
                      type: "paragraph",
                      content: [
                        {
                          type: "text",
                          text: "2018.09 - 2022.06"
                        }
                      ],
                      attrs: {
                        textAlign: "right"
                      }
                    }
                  ]
                },
                columnIndex: 2
              }
            ],
            order: 0
          }
        ]
      },
      {
        id: "work-1",
        title: "Work Experience",
        icon: "<path fill=\"currentColor\" d=\"M10 2h4a2 2 0 0 1 2 2v2h4a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8c0-1.11.89-2 2-2h4V4c0-1.11.89-2 2-2m4 4V4h-4v2z\"/>",
        order: 1,
        rows: [
          {
            id: "work-row-1",
            columns: 3,
            elements: [
              {
                id: "work-elem-1",
                content: {
                  type: "doc",
                  content: [
                    {
                      type: "paragraph",
                      content: [
                        {
                          type: "text",
                          text: "XX Tech Company"
                        }
                      ],
                      attrs: {
                        textAlign: "left"
                      }
                    }
                  ]
                },
                columnIndex: 0
              },
              {
                id: "work-elem-2",
                content: {
                  type: "doc",
                  content: [
                    {
                      type: "paragraph",
                      content: [
                        {
                          type: "text",
                          text: "Frontend Engineer"
                        }
                      ],
                      attrs: {
                        textAlign: "center"
                      }
                    }
                  ]
                },
                columnIndex: 1
              },
              {
                id: "work-elem-3",
                content: {
                  type: "doc",
                  content: [
                    {
                      type: "paragraph",
                      content: [
                        {
                          type: "text",
                          text: "2022.07 - Present"
                        }
                      ],
                      attrs: {
                        textAlign: "right"
                      }
                    }
                  ]
                },
                columnIndex: 2
              }
            ],
            order: 0
          },
          {
            id: "work-row-2",
            columns: 1,
            elements: [
              {
                id: "work-elem-4",
                content: {
                  type: "doc",
                  content: [
                    {
                      type: "paragraph",
                      content: [
                        {
                          type: "text",
                          text: "Responsible for frontend development of the company's core products using React, TypeScript and other tech stacks."
                        }
                      ],
                      attrs: {
                        textAlign: "left"
                      }
                    }
                  ]
                },
                columnIndex: 0
              }
            ],
            order: 1
          }
        ]
      }
    ],
    avatar: "/default-avatar.jpg",
    createdAt: now,
    updatedAt: now
  }
}

/**
 * Create a new resume module
 */
export function createNewModule(order: number): ResumeModule {
  return {
    id: `module-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    title: "New Module",
    icon: undefined,
    order,
    rows: [],
  }
}

/**
 * Create a new personal info item
 */
export function createNewPersonalInfoItem(): PersonalInfoItem {
  return {
    id: `info-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    label: "New label, e.g.: Phone, Email, etc.",
    value: {
      content: "",
      type: "text",
    },
    icon: "mdi:information",
    order: 0,
  }
}

/**
 * Create a new job intention item
 */
export function createNewJobIntentionItem(type: 'workYears' | 'position' | 'city' | 'salary' | 'custom', order: number): JobIntentionItem {
  const labels = {
    workYears: 'Work Experience',
    position: 'Job Intention',
    city: 'Target City',
    salary: 'Expected Salary',
    custom: 'Custom'
  }

  return {
    id: `jii-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    label: labels[type],
    value: '',
    order,
    type,
    salaryRange: type === 'salary' ? { min: undefined, max: undefined } : undefined
  }
}

/**
 * Export resume data as .re file
 */
export function exportToMagicyanFile(resumeData: ResumeData): string {
  const magicyanFile: ResumeFile = {
    version: "1.0.0",
    data: {
      ...resumeData,
      updatedAt: new Date().toISOString(),
    },
    metadata: {
      exportedAt: new Date().toISOString(),
      appVersion: "1.0.0",
    },
  }

  return JSON.stringify(magicyanFile, null, 2)
}

/**
 * Import resume data from .re file content
 */
export function importFromMagicyanFile(fileContent: string): ResumeData {
  if (!fileContent.trim()) {
    throw new Error("File content is empty")
  }

  const magicyanFile: ResumeFile = JSON.parse(fileContent)

  if (!magicyanFile || typeof magicyanFile !== "object") {
    throw new Error("Invalid file format")
  }

  if (!magicyanFile.version) {
    throw new Error("Missing version info")
  }

  if (!magicyanFile.data) {
    throw new Error("Missing resume data")
  }

  const data = magicyanFile.data
  if (!data.title || typeof data.title !== "string") {
    throw new Error("Resume title format error")
  }

  if (!data.personalInfoSection || !Array.isArray(data.personalInfoSection.personalInfo)) {
    throw new Error("Personal info format error")
  }

  if (!Array.isArray(data.modules)) {
    throw new Error("Resume module format error")
  }

  for (const item of data.personalInfoSection.personalInfo) {
    if (!item.id || !item.label || typeof item.value !== "object") {
      throw new Error("Personal info item format error")
    }
  }

  for (const mod of data.modules) {
    if (!mod.id || typeof mod.title !== "string" || typeof mod.order !== "number") {
      throw new Error("Resume module format error")
    }
  }

  const now = new Date().toISOString()

  // Handle layout config: prioritize new layout attribute
  let layout = data.personalInfoSection?.layout
  if (!layout) {
    layout = {
      mode: 'grid',
      itemsPerRow: 2
    }
  }

  const avatarType = data.personalInfoSection?.avatarType === "idPhoto" ? "idPhoto" : "default"
  const avatarShape = avatarType === "idPhoto"
    ? "square"
    : (data.personalInfoSection?.avatarShape === "square" ? "square" : "circle")

  return {
    ...data,
    personalInfoSection: {
      personalInfo: data.personalInfoSection?.personalInfo || [],
      showPersonalInfoLabels: data.personalInfoSection?.showPersonalInfoLabels !== undefined ? data.personalInfoSection.showPersonalInfoLabels : true,
      avatarShape,
      avatarType,
      layout: layout,
    },
    createdAt: data.createdAt || now,
    updatedAt: now,
  }
}

/**
 * Download file locally
 */
export function downloadFile(content: string, filename: string, mimeType = "application/json") {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/**
 * Generate PDF filename
 */
export function generatePdfFilename(resumeTitle: string): string {
  const base = (resumeTitle || '').trim() || 'Untitled';
  const encoded = base.replace(/[\x00-\x7F]/g, (ch) => {
    // Keep RFC3986 unreserved: ALPHA / DIGIT / "-" / "." / "_" / "~"
    if (/[A-Za-z0-9\-_.~]/.test(ch)) return ch;
    // Encode other ASCII characters (including spaces, slashes, etc.)
    return encodeURIComponent(ch);
  });
  const timestamp = new Date().toISOString().slice(0, 10)

  return `resume-${encoded}-${timestamp}.pdf`;
}

/**
 * Validate resume data integrity
 */
export function validateResumeData(data: ResumeData): { isValid: boolean; errors: string[] } {
  const errors: string[] = []

  if (!data.title?.trim()) {
    errors.push("Resume title cannot be empty")
  }

  if (!data.personalInfoSection || !Array.isArray(data.personalInfoSection.personalInfo)) {
    errors.push("Personal info format error")
  } else {
    data.personalInfoSection.personalInfo.forEach((item, index) => {
      if (!item.id || !item.label?.trim()) {
        errors.push(`Personal info item ${index + 1} format error`)
      }
    })
  }

  if (!Array.isArray(data.modules)) {
    errors.push("Resume module format error")
  } else {
    data.modules.forEach((module, index) => {
      if (!module.id || typeof module.title !== "string") {
        errors.push(`Resume module item ${index + 1} format error`)
      }
    })
  }

  // Validate showPersonalInfoLabels attribute
  if (data.personalInfoSection?.showPersonalInfoLabels !== undefined && typeof data.personalInfoSection.showPersonalInfoLabels !== "boolean") {
    errors.push("Show personal info labels setting format error")
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}
