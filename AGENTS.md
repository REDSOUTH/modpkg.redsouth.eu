# MODPKG — Project Guidelines

## Overview
**MODPKG** (`modpkg.redsouth.eu`) is a React + Vite + TypeScript client-first web app for creating, versioning, verifying, and exporting Minecraft modpacks (`.mpkg` / `.mpkg-proj` / `.zip`).

- **Ecosystem separation:** Server pages, news, live player status, maintenance mode, and REDSOUTH whitelist were extracted into a separate REDSOUTH Studio project (**LOBBY by REDSOUTH Studio**). Keep MODPKG focused strictly on modpack creation and management.
- **Ignore legacy folders:** Do not inspect old sibling directories outside this repository.

## Key Architecture & Files
- `src/context/pack-context.tsx` — Active pack state (`modpkg_active_pack_id`), version management (`createNewVersion`, `updateVersionMeta`, `deleteVersion`, `listed` flag), and verification state.
- `src/lib/storage/package-storage.ts` — Local index + IndexedDB persistence (`modpkg_db` / `pack_data`).
- `src/lib/versions.ts` — `bumpSemver`, `RELEASE_CHANNEL_STYLES`, `normalizeReleaseChannel`, `formatLoaderName`.
- `src/functions/export-zip.ts` & `src/functions/export-package.ts` — Build/export pipeline (never skip unverified mods prematurely; fail strictly on missing fixed versions instead of silently falling back to `versions[0]`).
- `src/pages/editor/` — Editor topbar (`VersionDropdownSelector`), collapsible filter sidebar (`EditorSidebar`), `ModGrid`, `CustomFilesWorkspace`, right dock (`SelectedDock`), `PackSettingsModal`, and `PackVersionsModal`.
- `src/pages/library/` — My MODPKGs page & `LibrarySidebar`.
- `src/pages/my-resources/` — Custom content & custom config files manager & `MyResourcesSidebar`.

## Visual & UI Conventions
- **Surfaces (neutral dark grays — avoid bluish grays like `bg-muted/40` / `bg-muted/50` for cards/panels):**
  - Dialog/page base: `bg-card`, `bg-background`
  - Panels, cards & form containers: `bg-muted dark:bg-[#141414] border border-border dark:border-[#262626]`
  - Hover surfaces: `hover:bg-muted/80 dark:hover:bg-[#1E1E1E]`
  - Primary accent: `#FE5000` (hover `#E04700`)
- **Typography:** `Poppins` for UI, **`JetBrains Mono`** for `font-mono` (configured in `index.html`, `src/index.css`, and `tailwind.config.ts`).
- **Dialogs & modals:** Use the flex-centered portal wrapper in `src/components/ui/dialog.tsx` (`max-h-[92dvh] flex flex-col`) to avoid sub-pixel top border artifacts on tall modals. Avoid unnecessary expand/collapse transitions inside modals.
- **Version UI:**
  - Always capitalize loader names via `formatLoaderName` (e.g., `Minecraft 26.3 • Fabric`).
  - No colored dots next to release channels (`Release`, `Beta`, `Alpha`) in selectors or cards.
  - Use uppercase `FieldLabel` labels consistently across settings and version forms.
  - Keep `listed` (`Listada` / `No listada`) support on `PackReleaseData`.
- **Responsive design:**
  - `Header` includes an animated mobile navigation drawer (`<md`) and `max-md:relative` logo placement.
  - `RootLayout` uses `overflow-x-clip` and a responsive Home logo overlay (no fixed `1140px` overflow on mobile).
  - Editor, Library, and My Resources sidebars (and `SelectedDock`) stay sticky on `lg+` and smoothly slide in/out as overlay drawers on `<lg` via `transition-transform duration-300 ease-out`.

## Git & Deploy Workflow
- Active development happens on branch **`dev`**.
- **Never push or merge to `main` unless explicitly requested** (pushing to `main` triggers deployment).
- Note: GitHub moved the remote to `https://github.com/REDSOUTH/modpkg.redsouth.eu.git`.
- Always run `npm run build` before committing changes.

## Communication Preference
- Respond concisely in **Spanish**.
