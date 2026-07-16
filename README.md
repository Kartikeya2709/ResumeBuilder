# Resume Builder

> ⭐⭐⭐ **If this project is helpful to you, please give it a star!** Your support is the motivation for my continuous improvement and adding new features.

A flexible and powerful resume building and export tool that helps users quickly create, edit, and export clean, concise, and professional resumes with WYSIWYG support. Data is stored in the browser, making local save and resume management more secure.

## Features

- **User Center**: Centrally manage your resumes on the homepage, supporting search, sorting, batch selection and deletion, import/export
- **Local Storage**: Multiple resumes persisted to browser `localStorage`, ready to use whenever you open it (supports JSON backup and restore)
- **Resume Editing**: Intuitive interface, easily edit personal information and resume content
- **Modular Design**: Support adding, deleting and reordering resume modules
- **Real-time Preview**: Instantly view resume editing results
- **PDF Export**: Priority server-side Chromium rendering of the same HTML/CSS to generate clean PDF; automatically falls back to browser printing with guidance when unavailable
- **Image Export**: Supports exporting to PNG, JPG, WEBP, SVG and other image formats
- **Rich Text Support**: Supports free text formatting, such as font, font size, color, alignment, bold, URL links, etc.
- **Responsive**: Supports free combination of different modules/layouts, automatically adjusts element sizes

<p align="left">
  <a href="https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fwzdnzd%2Fresume&env=SITE_PASSWORD&project-name=resume&repository-name=resume" target="_blank" rel="noopener noreferrer"><img src="https://vercel.com/button" alt="Vercel" height="30"></a>
  &nbsp;
  <a href="https://edgeone.ai/pages/new?repository-url=https%3A%2F%2Fgithub.com%2Fwzdnzd%2Fresume&env=SITE_PASSWORD&project-name=resume&repository-name=resume" target="_blank" rel="noopener noreferrer"><img src="https://cdnstatic.tencentcs.com/edgeone/pages/deploy.svg" alt="EdgeOne Pages" height="30"></a>
</p>

## Example Screenshots
1. User Center: Localized centralized management of multiple resumes
![User Center](./docs/user-center.png)

1. Edit and Preview: View rendering results anytime
![Edit and Preview Interface](./docs/edit-preview.png)

1. Edit Only: Focus on writing
![Edit Only](./docs/edit-only.png)

1. Preview Only: See the resume effect at a glance
![Preview Only](./docs/preview-only.png)

1. Free Layout: Multiple options like left-aligned/centered alignment, column adjustment, etc.
![Free Layout](./docs/multi-line.png)

1. Multiple Export Methods: Different outputs for different needs
![Export Methods](./docs/export.png)

1. Tag Feature: Add tags for companies or projects, let HR/interviewers quickly understand you
![Tag Addition](./docs/tags.png)

## Tech Stack

- **Frontend Framework**: Next.js
- **UI Components**: Shadcn UI
- **Styling**: Tailwind CSS
- **PDF Generation**: puppeteer-core + @sparticuz/chromium (Serverless friendly)
- **Icons**: Iconify

## Quick Start

### Install Dependencies

```bash
# Install dependencies using pnpm
pnpm install
```

### Run Development Environment

```bash
pnpm dev
```

The app will start at [http://localhost:3000](http://localhost:3000). `puppeteer-core` and `@sparticuz/chromium` are integrated by default; server-side PDF can be used directly; when unavailable, it automatically falls back to browser printing.

### Build Production Version

```bash
pnpm build
```

## Project Structure
```
/
├── app/
│  ├── globals.css
│  ├── layout.tsx
│  ├── page.tsx                         # Homepage: User Center (local resume management)
│  ├── edit/
│  │  ├── new/page.tsx                  # New resume (optionally carry ?clone=ID to pre-fill)
│  │  └── [id]/page.tsx                 # Edit locally saved resume
│  ├── view/[id]/page.tsx               # Preview only locally saved resume
│  ├── pdf/preview/[filename]/page.tsx  # Online PDF preview page (server-side priority, auto fallback to print)
│  ├── print/page.tsx                   # Print-only page (for Chromium rendering)
│  ├── auth/page.tsx                    # Access password input page (optional)
│  └── api/
│     ├── auth/route.ts                 # Auth interface (set Cookie)
│     ├── image-proxy/route.ts          # Remote image proxy (for export anti-cross-origin)
│     └── pdf/
│        ├── health/route.ts            # Health check (try to start headless browser)
│        ├── [filename]/route.ts        # Generate and cache PDF (POST→303→GET download/preview)
│        └── route.ts                   # Directly generate and return PDF (Puppeteer + Chromium)
├── components/
│  ├── user-center.tsx                  # User Center (homepage)
│  ├── export-button.tsx                # One-click export (PDF/image/JSON)
│  ├── resume-builder.tsx               # Resume editing main interface
│  ├── resume-preview.tsx               # HTML preview (PDF and preview share same HTML/CSS)
│  ├── print-content.tsx                # Print content container
│  ├── pdf-viewer.tsx                   # Auto select: server-side PDF or browser print
│  └── ui/…                             # Shadcn UI basic component collection
├── hooks/
│  ├── use-mobile.ts
│  └── use-toast.ts
├── lib/
│  ├── utils.ts                         # General utilities (default templates, export tools, etc.)
│  └── storage.ts                       # Local storage wrapper (localStorage)
├── styles/
│  ├── globals.css
│  ├── print.css                        # Print styles
│  └── tiptap.css                       # Rich text editor styles
├── public/
│  ├── NotoSansSC-Medium.ttf            # Font (shared by preview/print)
│  ├── template.json                    # Example resume data
│  └── …
└── types/
   └── resume.ts
```

## Resume Data
```typescript
export interface ResumeFile {
  version: string;
  data: ResumeData;
  metadata: {
    exportedAt: string;
    appVersion: string;
  };
}

export interface ResumeData {
  title: string;                     // Resume title/name
  centerTitle?: boolean;             // Whether title is centered
  personalInfoSection: PersonalInfoSection; // Personal info module (supports inline/grid)
  jobIntentionSection?: JobIntentionSection; // Job intention module (optional)
  modules: ResumeModule[];           // Other modules (education/experience/projects, etc.)
  avatar?: string;                   // Avatar URL (can be data:URL)
  createdAt: string;
  updatedAt: string;
}
```

## Feature Description
> Based on [resume-builder](https://github.com/magicyan418/resume-builder) secondary development, thanks to the original author's open source.

### User Center and Local Storage

- Homepage is the user center: centrally manage locally saved resume entries
- Data stored in browser `localStorage`, fully local and more secure
- Actions: new, edit, preview, copy (pre-fill from existing entries), import and export, batch selection and deletion, etc.
- Support search by title, sort by name/creation time/update time
- Insufficient space will prompt to export JSON as backup before clearing

### Personal Info Editing

Support adding, editing and deleting personal info items, such as name, phone, email, etc. Each info item can have a label, value, and icon set.

### Job Intention

Support adding, editing and deleting personal job intentions, expected salary, target city and other information.

### Resume Modules

Support multiple types of resume modules, such as education, work experience, project experience, etc. Each module can contain a title, icon, and detailed content.

### PDF Export (Server-side Priority, Auto Fallback)

- Server-side priority: `POST /api/pdf` uses `puppeteer-core + @sparticuz/chromium` to open `/print`, passes data via `sessionStorage`, sets `displayHeaderFooter:false`, `printBackground:true`, `preferCSSPageSize:true`, returns clean `application/pdf` (inline).
- Fallback experience: If server-side is unavailable or fails, automatically use browser printing (WYSIWYG), the interface will prompt:
  - Turn off "Headers and footers"
  - Check "Background graphics"

Environment Variables (optional)
- `NEXT_PUBLIC_FORCE_SERVER_PDF=true` Force server-side PDF
- `NEXT_PUBLIC_FORCE_PRINT=true` Force browser printing
- `PUPPETEER_EXECUTABLE_PATH=/path/to/chrome` or `CHROME_PATH=/path/to/chrome` Specify system Chrome executable (more stable on some platforms)

API Description
- `GET /api/pdf/health`: Health check, verify headless launch capability
- `POST /api/pdf`: Pass in `{ resumeData }`, directly return `application/pdf`
- `POST /api/pdf/:filename`: Pass in `{ resumeData }`, after generation return `303` to `GET /api/pdf/:filename?token=...` (for inline preview/download)
- `GET /api/pdf/:filename?token=...`: Short-term cache (about 5 minutes) inline return PDF
- `GET /api/image-proxy?url=...`: Image proxy, used to avoid cross-origin and canvas pollution when exporting images

### Deploy to Vercel

- Only supports Node.js Runtime Serverless Functions (not Edge).
- We declared `export const runtime = 'nodejs'` and `dynamic = 'force-dynamic'` in `route.ts`.
- Dependencies: `puppeteer-core`, `@sparticuz/chromium` (Serverless friendly). No binary packaging needed.
- Recommended to increase function timeout and memory in project settings (e.g., 1024MB/1536MB).

### Data Import/Export

- In "User Center" you can import `.json` files; export supports JSON, PDF, PNG/JPG/WEBP/SVG multiple formats
- The edit page also has a built-in export menu in the top right; PDF export defaults to server-side, can fall back to browser printing

## Custom Themes

The project uses Tailwind CSS for style management, you can extend styles and themes as needed (see styles and component code).

## Access Password Protection

If you want simple password protection for page access, set the environment variable `SITE_PASSWORD`. When this variable exists and is not empty:
- Users visiting any page will first be redirected to `/auth` to enter a password;
- After verification, the server writes a cookie valid for 30 days in the browser, no need to enter again for subsequent visits;
- If `SITE_PASSWORD` is not configured, authentication is not enabled, normal access.

Usage:
- Add or edit the `.env.local` file in the project root, add:

```
SITE_PASSWORD=your access password
```

Notes:
- We do not save plaintext passwords in cookies, but save their SHA-256 digest;
- Middleware only applies to page routes, does not intercept `/_next/*`, `/favicon.ico`, `/robots.txt` and auth-related paths `/auth`, `/api/auth`;
- To disable authentication, delete or clear `SITE_PASSWORD`.

## TODO

### Integrate AI Services
- [ ] Allow users to customize service providers and models, supporting OpenAI, Anthropic, Gemini and other interface types
- [ ] Combine Job Description to automatically write, polish, optimize, and correct resumes
- [ ] Provide interview preparation suggestions based on resume
- [ ] Mock interviews
- [ ] Use AI Agent to automatically fetch and aggregate similar position interview experiences from the web and display them

### Personalized Resume Styles
- [ ] Provide more resume templates for selection, can refer to [novoresume](https://novoresume.com/cv-templates)

### Support Encrypted Remote Storage
- [ ] Integrate WebDAV, Google Cloud, OneDrive, etc. for data storage and sync
- [ ] User-defined encryption password

## License

MIT
