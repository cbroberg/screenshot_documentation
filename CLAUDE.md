# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Screenshot Documentation Tool - a React/TypeScript application for documenting iPhone screenshots with notes and exporting them in multiple formats (PDF, ZIP with markdown, standalone markdown).

**Language:** Danish (all UI text and error messages)

## Build Commands

```bash
npm run dev      # Start Vite dev server (http://localhost:5173)
npm run build    # Production build to dist/
npm install      # Install dependencies
```

No test framework or linting tools are configured.

## Architecture

### Tech Stack
- **Build:** Vite 6.x with React plugin
- **UI:** React 18 + TypeScript
- **Styling:** Tailwind CSS v4 with CSS variables for theming
- **Components:** shadcn/ui (Radix UI primitives) in `src/app/components/ui/`
- **Export:** jsPDF for PDFs, jszip for ZIP archives

### Path Alias
`@` maps to `./src` (configured in vite.config.ts)

### Source Structure
```
src/
├── main.tsx                    # Entry point
├── app/
│   ├── App.tsx                 # Main component, manages screenshots state
│   ├── components/
│   │   ├── ScreenshotItem.tsx  # Screenshot display + note editor
│   │   ├── Settings.tsx        # Path & width configuration
│   │   └── ui/                 # shadcn/ui components
│   └── utils/
│       └── exportUtils.ts      # PDF, ZIP, Markdown export logic
└── styles/
    ├── tailwind.css            # Tailwind v4 config
    └── theme.css               # Design tokens (oklch colors)
```

### State Management
Simple React useState - no external state library. Screenshots stored as array with unique IDs (`${Date.now()}-${Math.random()}`).

### Export Functions (src/app/utils/exportUtils.ts)
- `exportToPDF()` - A4 pages with iPhone aspect ratio (19.5:9)
- `exportToZip()` - Creates `images/` folder + `dokumentation.md`
- `exportToMarkdown()` - Table-based layout with configurable image width

## Styling Conventions

- Utility-first Tailwind CSS
- Design tokens via CSS variables in `src/styles/theme.css`
- Dark mode support with oklch color system
- Responsive breakpoints using Tailwind's `md:` prefix
