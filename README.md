# Sliver AI Monorepo

Welcome to the Sliver AI Monorepo, the home of the Sliver AI APP family. This repository is organized as a monorepo to promote code reuse and consistency across all Sliver AI projects.

## Project Structure

```
sliver-ai-monorepo/
├── apps/
│   ├── therapy-app/         # AI Guided Therapy App (Blueprint)
│   └── sliver-chat-base/    # Base Chat Template (Legacy/Reference)
├── packages/
│   ├── ai-services/         # Core AI logic (Gemini, TTS, SST, Translation)
│   └── ui/                  # Reusable UI components
├── package.json             # Root package.json with workspaces
└── tsconfig.json            # Global TypeScript configuration with path aliases
```

## Core Features (Snipped & Modularized)

The following core features have been extracted into shared packages:

1.  **Multi-Language Real-Time Translation**: Handled by `@sliver/ai-services` using Gemini LLM.
2.  **Text-to-Speech (TTS)**: Modularized in `@sliver/ai-services`.
3.  **Speech-to-Text (SST)**: Integration utilities in `@sliver/ai-services`.
4.  **PRISM Insight**: Actionable therapeutic tips logic in `@sliver/ai-services` and UI in `@sliver/ui`.
5.  **SMART Goal Refinement**: LLM-powered goal sharpening in `@sliver/ai-services`.
6.  **Robust Error Handling**: Shared `ErrorBoundary` and error management in `@sliver/ui`.

## Getting Started

### Prerequisites

- Node.js v20.9+
- A Gemini API Key (set in `apps/therapy-app/.env`)

### Installation

```bash
npm install
```

### Development

To start the therapy app:

```bash
npm run dev -w therapy-app
```

## Hosting Recommendations

For a monorepo like this, we recommend the following hosting strategies:

1.  **Netlify (Recommended for TanStack Start)**:
    - Netlify has excellent monorepo support.
    - You can link each app in `apps/` to a separate Netlify site.
    - Set the **Base directory** to the specific app folder (e.g., `apps/therapy-app`).
    - The **Build command** should be `npm run build` (run from the app's base directory).
    - **Publish directory** is usually `.output` or `dist` depending on the build output.

2.  **Vercel**:
    - Similar to Netlify, Vercel supports monorepos out of the box.
    - It automatically detects workspaces and optimizes builds.

3.  **GitHub Actions + GH Pages/S3**:
    - You can use GitHub Actions to build each app and deploy them to different subdomains or paths.

## Sanitization Notes

- All API keys should be stored in environment variables (`.env` files or CI/CD secrets).
- Shared logic is isolated in `packages/` to ensure a "clean" base for future Sliver AI projects.
