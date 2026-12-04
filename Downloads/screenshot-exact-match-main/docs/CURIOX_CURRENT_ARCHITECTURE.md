# CurioX — Current Frontend Architecture & Audit Report

> **Audit Date:** 2026-11-27  
> **Phase Status:** Phase 0 (Frontend Workspace Foundation)  
> **Repository Root:** `screenshot-exact-match-main` (`package.json` name: `tanstack_start_ts`)

---

## 1. Executive Summary

CurioX is currently a **Phase 0 frontend foundation** built on **TanStack Start** (React 19 + TypeScript + Vite 8 + Nitro) and originally scaffolded with **Lovable** (`@lovable.dev/vite-tanstack-config`). It implements a responsive student workspace shell (`WorkspaceShell`), an overview landing/dashboard view (`Workspace`), a modular navigation/search catalog (`learningModules`), an explicit disconnected service contract (`learningService`), and a design-token system in Tailwind CSS v4 (`oklch` dark-default / light-ready tokens).

There is **no active backend, database, authentication, AI integration, or persistent student data** yet. All 11 learning modules currently resolve to informational `"Planned for Phase X"` dialogs rather than functional pages or APIs.

---

## 2. Technology Stack & Tooling

| Layer                                                      | Observed Implementation                                                                                                                                                                                                                                                     | Key Files                                         |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| **Framework & SSR**                                        | TanStack Start (`@tanstack/react-start@1.168.61`), TanStack Router (`1.170.42`), TanStack Query (`5.101.1`)                                                                                                                                                                 | `src/start.ts`, `src/server.ts`, `src/router.tsx` |
| **UI Library**                                             | React `^19.2.0`, React DOM `^19.2.0`                                                                                                                                                                                                                                        | `package.json`                                    |
| **Language**                                               | TypeScript `^5.8.3` with strict compiler flags (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noPropertyAccessFromIndexSignature`)                                                                                                                   | `tsconfig.json`                                   |
| **Build & Server Runtime**                                 | Vite `8.1.7`, Nitro `3.0.260603-beta` (`cloudflare-module` preset via `@lovable.dev/vite-tanstack-config@2.28.0`)                                                                                                                                                           | `vite.config.ts`                                  |
| **Styling & Design System**                                | Tailwind CSS v4 (`@tailwindcss/vite@^4.3.5`), `tw-animate-css@^1.3.4`, `oklch` CSS variables, Geist font via Google Fonts                                                                                                                                                   | `src/styles.css`, `src/routes/__root.tsx`         |
| **UI Primitives & Icons**                                  | 46 shadcn/ui (`new-york` style) components backed by `@radix-ui/react-*` and `lucide-react@^0.575.0`                                                                                                                                                                        | `components.json`, `src/components/ui/*`          |
| **Validation / Forms / Charts (Installed, Not Yet Wired)** | `zod@^4.6.7`, `react-hook-form@^7.71.2`, `@hookform/resolvers@^5.2.2`, `recharts@^2.15.4`, `sonner@^2.0.7`, `cmdk@^1.1.1`, `date-fns@^4.1.0`, `vaul@^1.1.2`, `embla-carousel-react@^8.6.0`, `input-otp@^1.4.2`, `react-day-picker@^9.14.0`, `react-resizable-panels@^4.6.5` | `package.json`                                    |
| **Package Manager**                                        | `bun.lock` + `bunfig.toml` (Lovable default, 24h `minimumReleaseAge = 86400`), `README.md` also documents `npm`                                                                                                                                                             | `bun.lock`, `bunfig.toml`, `README.md`            |
| **Testing**                                                | Vitest `^4.1.12`, `jsdom@^20.0.3`, `@testing-library/react@^16.0.0`, `@testing-library/jest-dom@^6.6.0`                                                                                                                                                                     | `vitest.config.ts`, `src/test/*`                  |
| **Linting & Formatting**                                   | ESLint `^9.32.0`, `typescript-eslint@^8.73.0`, Prettier `^3.7.3`, `eslint-plugin-prettier@^5.2.6`                                                                                                                                                                           | `eslint.config.js`, `.prettierrc`                 |

---

## 3. Project Structure

```text
.
├── .lovable/project.json            # Lovable template metadata (tanstack_start_ts_current)
├── AGENTS.md                        # Lovable + CurioX architectural rules
├── PHASE-0-REPORT.md                # Phase 0 summary written during initial scaffold
├── roadmap.md                       # Phase 0 checklist
├── bun.lock / bunfig.toml           # Bun lockfile & supply-chain release-age config
├── components.json                  # shadcn/ui CLI configuration (new-york, slate, cssVariables)
├── public/
│   ├── favicon.ico
│   └── robots.txt
└── src/
    ├── router.tsx                   # Per-request QueryClient + TanStack Router factory
    ├── routeTree.gen.ts             # Auto-generated TanStack Router manifest (do not edit)
    ├── server.ts                    # SSR worker entry wrapping h3 errors into HTML error page
    ├── start.ts                     # TanStack Start middleware (errorMiddleware + csrfMiddleware)
    ├── styles.css                   # Central design tokens (:root/.dark, .light) & layout CSS
    ├── config/
    │   └── modules.ts               # 11 planned modules, featured subset, 5-step journey, search helper
    ├── data/
    │   └── demo.ts                  # Empty demonstration session array (demoSessions = [])
    ├── types/
    │   └── learning.ts              # LearningState, LearningSession, ServiceResult<T>, LearningService
    ├── services/
    │   └── learning.ts              # Disconnected adapter returning { status: "unavailable", ... }
    ├── features/workspace/
    │   ├── workspace.tsx            # Overview landing/dashboard page content
    │   └── concept-art.tsx          # Inline SVG hero diagram
    ├── components/
    │   ├── layout/workspace-shell.tsx  # Persistent sidebar, mobile drawer, topbar, global dialogs
    │   ├── shared/module-dialog.tsx    # "Planned for Phase X" modal for unbuilt modules
    │   ├── shared/states.tsx           # EmptyState, LoadingState, ErrorState
    │   └── ui/*                        # 46 shadcn/ui Radix primitives
    ├── hooks/
    │   └── use-mobile.tsx           # window.matchMedia hook (< 768px)
    ├── lib/
    │   ├── error-capture.ts         # Out-of-band server error capture for h3 500 normalization
    │   ├── error-page.ts            # Static HTML fallback error page
    │   ├── lovable-error-reporting.ts # Client boundary error forwarding to Lovable telemetry hooks
    │   └── utils.ts                 # cn() helper (clsx + tailwind-merge)
    ├── routes/
    │   ├── README.md                # TanStack Start file-based routing conventions
    │   ├── __root.tsx               # HTML shell, head meta, Geist font, QueryClientProvider, 404/Error UI
    │   ├── index.tsx                # "/" — Phase 0 Workspace Preview wrapped in WorkspaceShell
    │   ├── app.tsx                  # "/app" — Layout route wrapping child <Outlet /> in WorkspaceShell
    │   └── app.dashboard.tsx        # "/app/dashboard" — Renders Workspace inside "/app" layout
    └── test/
        ├── setup.ts                 # jsdom globals (scrollTo, matchMedia)
        ├── foundation.test.ts       # Service unavailability, empty demo data, module search tests
        └── app-routing.test.tsx     # Router matching tests for "/" and "/app/dashboard"
```

---

## 4. Routing Architecture

TanStack Start uses **file-based routing** in `src/routes/`, compiled into `src/routeTree.gen.ts`:

| Route File                     | URL Path         | Component / Behavior                                                                                                                                                                         | Auth / Protection          |
| ------------------------------ | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| `src/routes/__root.tsx`        | Root shell       | `RootShell` (`<html>`, `<HeadContent />`, `<Scripts />`), `RootComponent` (`QueryClientProvider` + `<Outlet />`), `NotFoundComponent` (404), `ErrorComponent` (boundary + Lovable telemetry) | None                       |
| `src/routes/index.tsx`         | `/`              | Renders `<WorkspaceShell><Workspace /></WorkspaceShell>` as the Phase 0 preview entry                                                                                                        | Public                     |
| `src/routes/app.tsx`           | `/app` (layout)  | Renders `<WorkspaceShell><Outlet /></WorkspaceShell>`                                                                                                                                        | Public (no auth guard yet) |
| `src/routes/app.dashboard.tsx` | `/app/dashboard` | Renders `<Workspace />` inside `/app` shell                                                                                                                                                  | Public (no auth guard yet) |

**Architectural rule from `AGENTS.md`:** `/app` owns the shared authenticated workspace layout via `<Outlet />`, while `/` remains the workspace preview until a dedicated public marketing site and auth flow are introduced.

---

## 5. Components, Feature Modules, and Design System

### 5.1 Layout & Shared Components

- **`WorkspaceShell` (`src/components/layout/workspace-shell.tsx`)**:
  - **Desktop fixed sidebar (`244px`, collapsing to `220px` below `1150px`, off-canvas drawer `<= 700px`)**: Brand header (`CurioX`), static `"Learning workspace / Personal space"` card, `Overview` navigation link (`/app/dashboard`), grouped navigation items (`Learn`, `Explore`, `Connect`) generated from `learningModules`, `"Stay curious."` card, `"Help & information"` button, and `"Guest explorer / Foundation preview"` profile button.
  - **Topbar (`76px` desktop, `64px` mobile)**: Mobile hamburger button, workspace title, search trigger (`"Search anything..."`), notification bell button, and `"CX"` avatar button.
  - **In-shell Dialogs**: Controlled by local `dialog` state (`"search" | "notifications" | "profile" | "help" | null`) and `selectedModule` state (`ModuleDialog`).
- **`ModuleDialog` (`src/components/shared/module-dialog.tsx`)**: Displays module icon, name, description, `"Planned for Phase X"` status badge, and explicit disclaimer that the experience is not yet connected.
- **`states.tsx` (`src/components/shared/states.tsx`)**: Reusable `EmptyState`, `LoadingState`, and `ErrorState` components.
- **`src/components/ui/*` (46 files)**: Full shadcn/ui toolkit ready for feature phases (`form`, `table`, `tabs`, `chart`, `sidebar`, `sheet`, `command`, `sonner`, `calendar`, `resizable`, `progress`, etc.). Currently only `Button`, `Dialog*`, and `Input` are imported by application code.

### 5.2 Feature Modules

- **`src/features/workspace/workspace.tsx`**: Renders the Phase 0 Overview workspace:
  - Breadcrumb + `"Foundation preview"` pill
  - Welcome hero + `ConceptArt` SVG (`src/features/workspace/concept-art.tsx`)
  - `"Where curiosity takes you"` 4-card grid (`featuredModules`: `learn`, `video`, `problems`, `labs`)
  - `"Learning is a journey, not a shortcut."` 5-step track (`Understand`, `Visualize`, `Practise`, `Apply`, `Improve`)
  - `"Your recent discoveries"` static `EmptyState` (`NO ACCOUNT CONNECTED`)
  - Footer
- **`src/config/modules.ts`**: Single source of truth for the 11 planned modules:
  - **Learn:** `learn` (AI Learning Studio, phase 5), `video` (AI Video Studio, phase 6), `problems` (Problem-Solving Studio, phase 7), `map` (Knowledge Map, phase 7)
  - **Explore:** `courses` (Courses & Learning Paths, phase 8), `library` (Learning Library, phase 9), `labs` (Virtual Labs, phase 10), `playground` (Brain Playground, phase 11)
  - **Connect:** `doubts` (Doubt Hub, phase 12), `guilds` (Learning Guilds, phase 13), `achievements` (Achievements, phase 13)

### 5.3 Design System & Styling

- **Tailwind CSS v4** configured directly inside `src/styles.css` via `@theme inline`.
- **Color system:** Exclusively `oklch` CSS custom properties (`--background`, `--card`, `--primary`, `--primary-bright`, `--ai`, `--cyan`, `--amber`, `--success`, `--destructive`, `--sidebar*`, `--chart-1..5`).
- **Theming:** `:root, .dark` defines dark mode as default; `.light` defines light mode variables, and `@custom-variant dark (&:is(.dark *));` is declared. However, no theme switcher UI or `<html>` class toggle is implemented yet.
- **Responsive breakpoints in `src/styles.css`:** `>= 1450px` (wide desktop), `<= 1150px` (compact sidebar), `<= 900px` (2-column module grid, `ConceptArt` hidden), `<= 700px` (mobile off-canvas drawer sidebar + compact topbar), plus `prefers-reduced-motion: reduce`.

---

## 6. State Management, Mock Data, Services, & Server Layer

- **Client State:** Local `React.useState` inside `WorkspaceShell` and `Workspace`. `QueryClient` is instantiated per-request in `src/router.tsx` and provided via `QueryClientProvider` in `src/routes/__root.tsx`, but **no queries or mutations are executed anywhere yet**.
- **Mock Data (`src/data/demo.ts`):** Deliberately empty (`export const demoSessions: readonly LearningSession[] = [];`). No fabricated student data is displayed.
- **Domain Contracts (`src/types/learning.ts`):** Defines `LearningState`, `LearningSession`, discriminated union `ServiceResult<T>` (`success` | `unavailable` | `error`), and `LearningService`.
- **Service Adapter (`src/services/learning.ts`):** `learningService.listSessions()` returns `{ status: "unavailable", reason: "Learning accounts and saved sessions are not connected yet." }`.
- **Server / Middleware (`src/server.ts`, `src/start.ts`):**
  - `src/server.ts`: Custom fetch entry normalizing h3-swallowed 500 JSON responses (`{"unhandled":true,"message":"HTTPError"}`) into an HTML error page using `src/lib/error-capture.ts`.
  - `src/start.ts`: Registers `errorMiddleware` and `csrfMiddleware` (`filter: (ctx) => ctx.handlerType === "serverFn"`). Includes placeholder comments noting `functionMiddleware: [attachSupabaseAuth]` for future Supabase integration.
- **Environment Variables:** None configured or referenced in `src/`. No `.env` or `.env.example` exists in the repository.

---

## 7. Verification Results (Step 2)

Dependencies were absent on disk (`node_modules/` missing, `bun` not installed locally). Installed 526 packages via `npm install --no-package-lock` (0 reported npm audit vulnerabilities).

| Check                  | Command                           | Outcome             | Details                                                                                                                                                                                                                                    |
| ---------------------- | --------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **TypeScript**         | `npx tsc --noEmit`                | **PASS** (exit `0`) | Strict type checking passed with 0 errors.                                                                                                                                                                                                 |
| **Unit & Route Tests** | `npm test` (`vitest run`)         | **PASS** (exit `0`) | 2 test files, 6 tests passed (`foundation.test.ts`: 4, `app-routing.test.tsx`: 2).                                                                                                                                                         |
| **Production Build**   | `npm run build` (`vite build`)    | **PASS** (exit `0`) | Client + SSR + Nitro `cloudflare-module` worker build succeeded (`.output/` generated). Warning: `inlineDynamicImports option is ignored because the codeSplitting option is specified.`                                                   |
| **ESLint & Prettier**  | `npm run lint` (`eslint .`)       | **FAIL** (exit `1`) | **92 problems (86 errors, 6 warnings)**: 86 `prettier/prettier` formatting errors across 15 `src/` files; 6 `react-refresh/only-export-components` warnings in `src/components/ui/{badge,button,form,navigation-menu,sidebar,toggle}.tsx`. |
| **Dev Server**         | `npm run dev` (`vite dev`)        | **PASS**            | Started in 293 ms on `http://localhost:8080/`. Info message: `vite-tsconfig-paths` is redundant in Vite 8 with `resolve.tsconfigPaths`.                                                                                                    |
| **Live Browser Check** | Chrome DevTools (`browser` agent) | **NOT RUN**         | Chrome remote debugging (`DevToolsActivePort`) is not active on this machine; runtime browser console, network, and live responsive checks could not be executed automatically.                                                            |

---

## 8. Identified Issues, Gaps & Technical Limitations

### 8.1 Mock & Incomplete Frontend Features

1. **All 11 learning modules are non-functional dialogs:** Clicking any sidebar module or featured card opens `ModuleDialog` (`"Planned for Phase X"`). No module routes exist under `src/routes/`.
2. **`learningService` is disconnected and unused by UI:** `Workspace` (`src/features/workspace/workspace.tsx`) renders a hardcoded `<EmptyState>` in `"Your recent discoveries"` rather than invoking `learningService.listSessions()` via `useQuery`.
3. **Global search is local metadata only:** `searchModules()` filters the 11 static items in `src/config/modules.ts`; there is no keyboard shortcut (`Cmd/Ctrl+K`) bound despite the `.search-hint` badge, and no backend search.
4. **Hardcoded active sidebar state:** In `WorkspaceShell`, the `"Overview"` `<Button data-active="true">` is hardcoded rather than derived from `useRouterState` / `Link` `activeProps`. Once child routes (`/app/learn`, `/app/courses`, etc.) are added, Overview would falsely remain highlighted.
5. **Non-interactive Workspace Switcher:** `.workspace-switch` (`"Learning workspace / Personal space"`) is a static `<div>`; future academic/class/guild contexts will require an interactive selector.
6. **Unused UI Infrastructure:** `Toaster` (`src/components/ui/sonner.tsx`) and `TooltipProvider` are not mounted in `__root.tsx`; light mode toggle is absent despite `.light` CSS variables; `src/components/ui/sidebar.tsx` is unused alongside custom `.sidebar` CSS.
7. **Component Test Coverage Gap:** Existing Vitest tests do not render React components in `jsdom` (`@testing-library/react` is installed but unused); interactive dialogs, mobile drawer accessibility, and route rendering are not covered by automated UI tests.

### 8.2 Security & Architecture Constraints Observed

1. **No Authentication or Route Guards:** `/app` and `/app/dashboard` are completely open. Server functions and protected loaders do not yet exist.
2. **Cloudflare Workers Runtime Constraint:** `@lovable.dev/vite-tanstack-config` builds Nitro targeting `cloudflare-module`. Therefore:
   - Server code inside TanStack Start (`serverFn` / API routes) cannot rely on Node-only APIs (`fs`, `child_process`, raw TCP Postgres without Hyperdrive/HTTP) or long-running CPU-heavy tasks (e.g., AI video rendering, code sandboxes).
3. **`ChartStyle` `dangerouslySetInnerHTML` (`src/components/ui/chart.tsx:73`):** Currently unused, but directly interpolates `id`, `key`, and `color` into a `<style>` tag. Must only ever receive validated static/sanitized color tokens, never untrusted user/AI input.
4. **`sidebar.tsx` Cookie Write (`src/components/ui/sidebar.tsx:86`):** Writes `document.cookie` without `SameSite=Lax` / `Secure` flags (currently unused).
5. **External Font CDN & Missing Security Headers:** Google Fonts `<link>` in `__root.tsx` loads over external HTTPS without self-hosted font fallback or CSP headers in `public/_headers`.
6. **Package Manager Drift:** Repository uses `bun.lock` + `bunfig.toml` (with 24h supply-chain guard), while `README.md` specifies `npm` and local environment lacks `bun`. Team should standardize on one lockfile/package manager or keep both consistent.
7. **Monolithic Styling in `src/styles.css`:** Layout and module styles live in a single 343-line CSS file using custom class names alongside Tailwind utilities. As 12+ feature modules are added, `src/styles.css` will need clear sectioning or feature-scoped styles to avoid specificity collisions while respecting `AGENTS.md`.
8. **Module Phase Number Drift:** `src/config/modules.ts` encodes phase numbers `5..13` (and `workspace-shell.tsx` mentions Phase 3 for accounts), which differ from the expanded 18-phase backend roadmap and should be updated as modules are delivered.
