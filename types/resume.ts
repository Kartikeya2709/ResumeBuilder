/**
 * Interface for personal info values
 */
export interface PersonalInfoValue {
  /** The corresponding value */
  content: string
  /** Value type: text or link */
  type?: "text" | "link"
  /** Display title when type is link (only used when type is link) */
  title?: string
}

/**
 * Data structure for personal info items
 */
export interface PersonalInfoItem {
  /** Label name */
  label: string
  /** Value info */
  value: PersonalInfoValue
  /** Icon name (from iconify) */
  icon?: string
  /** Unique identifier */
  id: string
  /** Sort order */
  order: number
}

/**
 * Interface for personal info layout configuration
 */
export interface PersonalInfoLayout {
  /** Layout mode: inline (compact single line) or grid (grid layout) */
  mode: 'inline' | 'grid'
  /** Number of items per row in grid mode (1-6 columns, only used when mode is grid) */
  itemsPerRow?: 1 | 2 | 3 | 4 | 5 | 6
}

/**
 * Data structure for personal info section
 */
export interface PersonalInfoSection {
  /** Personal info list */
  personalInfo: PersonalInfoItem[]
  /** Whether to show personal info labels */
  showPersonalInfoLabels?: boolean
  /** Avatar display style: circle or square */
  avatarShape?: 'circle' | 'square'
  avatarType?: 'default' | 'idPhoto'
  /** Personal info layout configuration */
  layout: PersonalInfoLayout
}

/**
 * Data structure for job intention items
 */
export interface JobIntentionItem {
  /** Unique identifier */
  id: string
  /** Label name */
  label: string
  /** Value content */
  value: string
  /** Sort order */
  order: number
  /** Type */
  type: 'workYears' | 'position' | 'city' | 'salary' | 'custom'
  /** Salary range (only used when type is salary) */
  salaryRange?: {
    min?: number
    max?: number
  }
}

/**
 * Data structure for job intention section
 */
export interface JobIntentionSection {
  /** Job intention item list */
  items: JobIntentionItem[]
  /** Whether enabled */
  enabled: boolean
}

// Tiptap JSON Content type (imported from @tiptap/core)
export interface JSONContent {
  type?: string
  attrs?: Record<string, any>
  content?: JSONContent[]
  marks?: {
    type: string
    attrs?: Record<string, any>
    [key: string]: any
  }[]
  text?: string
  [key: string]: any
}

// Content element - one column in a row (using Tiptap JSON format)
export interface ModuleContentElement {
  /** Unique identifier */
  id: string
  /** Rich text content in Tiptap JSON format */
  content: JSONContent
  /** Position index of this element in the row (0-3) */
  columnIndex: number
}

// Content row - a row can contain 1-4 columns
export interface ModuleContentRow {
  /** Unique identifier */
  id: string
  /** Row type: rich text row or tags row */
  type?: 'rich' | 'tags'
  /** Number of columns in this row (1-4) */
  columns: 1 | 2 | 3 | 4
  /** Elements contained in this row (array length = columns) */
  elements: ModuleContentElement[]
  /** Tag content for tag rows (used when type === 'tags') */
  tags?: string[]
  /** Row order */
  order: number
}

// Resume module
export interface ResumeModule {
  /** Unique identifier */
  id: string
  /** Module title */
  title: string
  /** Module icon (SVG string) */
  icon?: string
  /** Module order */
  order: number
  /** Module content (composed of multiple rows) */
  rows: ModuleContentRow[]
}

/**
 * Complete resume data structure
 */
export interface ResumeData {
  /** Resume title/name */
  title: string
  /** Whether the resume title is centered */
  centerTitle?: boolean
  /** Personal info section */
  personalInfoSection: PersonalInfoSection
  /** Job intention section */
  jobIntentionSection?: JobIntentionSection
  /** Resume module list */
  modules: ResumeModule[]
  /** Avatar URL (optional) */
  avatar?: string
  /** Creation time */
  createdAt: string
  /** Last modified time */
  updatedAt: string
}

/**
 * Local storage resume entry structure
 */
export interface StoredResume {
  /** Unique ID (generated using uuid/crypto.randomUUID) */
  id: string
  /** Creation time */
  createdAt: string
  /** Last updated time */
  updatedAt: string
  /** Actual resume data */
  resumeData: ResumeData
}

/** Key used for local storage */
export const LOCAL_STORAGE_KEY = "resume.entries"

/**
 * Data structure for file save/import
 */
export interface ResumeFile {
  /** File version */
  version: string
  /** Resume data */
  data: ResumeData
  /** File metadata */
  metadata: {
    /** Export time */
    exportedAt: string
    /** App version */
    appVersion: string
  }
}

/**
 * Editor state type
 */
export interface EditorState {
  /** Currently edited resume data */
  resumeData: ResumeData
  /** Whether in edit mode */
  isEditing: boolean
  /** Currently selected module ID */
  selectedModuleId?: string
  /** Whether to show preview */
  showPreview: boolean
}
