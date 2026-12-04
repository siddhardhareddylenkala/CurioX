# CurioX — Backend Architecture & Integration Roadmap

> **Purpose:** Practical, scalable, security-first backend architecture for CurioX built around the existing TanStack Start + Vite + Nitro (`cloudflare-module`) + Lovable codebase.

---

## 1. Backend Readiness Audit of the Existing Frontend

### What Already Supports Backend Integration Cleanly

- **TanStack Start Full-Stack Boundary:** `src/start.ts` already enforces `csrfMiddleware` on `serverFn` handlers and includes hooks for `requestMiddleware` / `functionMiddleware` (`attachSupabaseAuth` pattern documented in comments).
- **Per-Request QueryClient (`src/router.tsx`):** Isolated `new QueryClient()` per SSR request prevents cross-user data leakage during server-side rendering.
- **Explicit Domain & Service Separation:**
  - `src/types/learning.ts` defines `ServiceResult<T>` (`success` | `unavailable` | `error`), ideal for graceful degradation and React Query integration.
  - `src/services/learning.ts` isolates transport from UI components.
- **File-Based `/app` Layout (`src/routes/app.tsx`):** Child routes under `src/routes/app.*.tsx` automatically inherit `WorkspaceShell` via `<Outlet />`, enabling an authenticated app boundary at `/app` (`beforeLoad` guard) without rewriting existing pages.
- **Rich UI Primitive Toolkit (`src/components/ui/*`):** Forms (`react-hook-form` + `zod`), tables, tabs, charts (`recharts`), command palettes (`cmdk`), drawers, and toast notifications (`sonner`) are already installed.

### Required Frontend Refactoring (Minimal, Non-Breaking)

1. Mount `<Toaster />` (`sonner`) and `<TooltipProvider>` in `src/routes/__root.tsx` or `WorkspaceShell`.
2. Replace hardcoded `data-active="true"` on the sidebar `Overview` link with router-aware active state (`useMatchRoute` / `activeProps`).
3. Wire `Workspace` (`"Your recent discoveries"`) to `useQuery` calling `learningService` instead of static `<EmptyState>`.
4. Split `src/services/` by domain (`auth.ts`, `profile.ts`, `ai-studio.ts`, `courses.ts`, `practice.ts`, `labs.ts`, `community.ts`, `notifications.ts`, `admin.ts`) while preserving `ServiceResult<T>`.
5. Introduce a unified route-guard pattern in `src/routes/app.tsx` (`beforeLoad`) once authentication is connected.

---

## 2. Recommended Backend Architecture

Because the existing build targets **TanStack Start + Nitro (`cloudflare-module` Workers)** and is connected to **Lovable**, the ideal architecture for a student-built platform that can scale cleanly is a **Hybrid BaaS + Edge Server Functions + Async Worker** model:

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ Client Browser (React 19 + TanStack Router + TanStack Query)            │
└──────────────────────────────┬──────────────────────────────────────────┘
                               │ HTTPS + HttpOnly Session / Bearer JWT
                               ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ TanStack Start Edge BFF (src/routes/api/* & createServerFn)             │
│ - Input validation (Zod)                                                │
│ - Auth verification & RBAC middleware                                   │
│ - Rate limiting & AI token/cost budget checks                           │
│ - Lovable AI Gateway / LLM orchestration (LOVABLE_API_KEY server-only)  │
└──────────┬──────────────────────────────┬───────────────────────────────┘
           │                              │
           ▼                              ▼
┌───────────────────────────┐  ┌──────────────────────────────────────────┐
│ Supabase Platform         │  │ External Async Compute / Specialized     │
│ - PostgreSQL (+ pgvector) │  │ Services (Phase 11+):                    │
│ - Row-Level Security (RLS)│  │ - AI Video Rendering Worker (Queue +     │
│ - Supabase Auth (JWT/OAuth│  │   Manim / Remotion / FFmpeg container)   │
│ - Supabase Storage (S3)   │  │ - Sandboxed Code/Lab Runner (if needed)  │
│ - Realtime (notifications │  └──────────────────────────────────────────┘
│   & live doubt/guild feed)│
└───────────────────────────┘
```

### Why This Fits CurioX & Student Development

- **Zero-rewrite compatibility:** Matches `src/start.ts` (`attachSupabaseAuth`) and `AGENTS.md` (Lovable Cloud / Supabase + Lovable AI Gateway).
- **Edge-safe:** Cloudflare Workers cannot run heavy Python/FFmpeg rendering or long-running stateful pools; offloading DB to Supabase (HTTP/PostgREST + pooled Postgres) and Video rendering to an async job worker avoids platform limits.
- **Low operational overhead:** Managed Auth, Postgres, Storage, and Realtime let a small student team focus on educational features rather than DevOps, while standard SQL + Postgres remains portable if self-hosted later.

---

## 3. Database Choice & Reasoning

**Recommended Primary Database: PostgreSQL (via Supabase)**

- **Relational Integrity for Education Data:** Courses -> Modules -> Lessons -> Practice Questions -> Attempts -> Mastery Scores -> Knowledge Gaps are deeply relational and benefit from foreign keys, transactions, and composite indexes.
- **Row-Level Security (RLS):** Enforces student privacy, class-based access control, and moderator/admin boundaries directly in the database engine as defense-in-depth alongside server-function checks.
- **Vector Search (`pgvector`):** Built-in Postgres extension enables semantic search across Library notes, AI explanations, Doubt Hub questions, and Knowledge Map concepts without adding a separate vector DB initially.
- **JSONB Flexibility:** Supports polymorphic payloads (interactive Virtual Lab experiment parameters, Brain Playground puzzle states, step-by-step problem hints, AI structured lesson cards) within a strongly typed relational schema.
- **Lovable Constraint Note:** Per `AGENTS.md`, if Lovable Cloud/Supabase integration is active in Lovable, schema changes in `supabase/migrations/` should be triggered via Lovable (`send_message` / Lovable editor) rather than edited manually out-of-band, to keep Lovable's schema state synchronized.

---

## 4. Authentication Architecture

- **Provider:** **Supabase Auth** (Email + Password with email verification, Magic Link / OTP, and Google OAuth for student onboarding).
- **Session Handling in TanStack Start:**
  - Use SSR-compatible cookie/bearer session propagation (`@supabase/ssr` or Lovable's `attachSupabaseAuth` middleware in `src/start.ts`) so both SSR loaders and `createServerFn` receive a verified user identity.
  - **Never trust client-passed `userId` or `role`:** Always derive `auth.uid()` from the verified JWT/session on the server.
  - **Route Guards:**
    - Public routes: `/` (until marketing launch), `/login`, `/signup`, `/reset-password`.
    - Authenticated student workspace (`/app/*`): `beforeLoad` in `src/routes/app.tsx` checks session and redirects unauthenticated users to `/login?redirect=...`.
    - Onboarding gate: Authenticated users without a completed `academic_profiles` row are routed to `/app/onboarding` (grade/level, curriculum/board, subjects, learning goals).
    - Admin routes (`/app/admin/*`): Guarded by server-verified `admin` / `moderator` role check (never client-only UI hiding).

---

## 5. Database Structure Overview (Domain Map)

| Domain                         | Core Tables                                                                                                                 | Key Relationships & Notes                                                                                                                                                     |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Identity & Academics**       | `profiles`, `academic_profiles`, `user_roles`, `institutions`, `classes`, `class_enrollments`                               | 1:1 `profiles` to `auth.users`; `user_roles` separated from editable profile fields to prevent privilege escalation; `class_enrollments` maps students & teachers to classes. |
| **Curriculum & Courses**       | `subjects`, `courses`, `course_modules`, `lessons`, `course_access_rules`, `enrollments`, `lesson_progress`                 | `course_access_rules` restricts visibility by role, class, grade/board, or entitlement; `lesson_progress` tracks `LearningState` (`not-started` -> `mastered`).               |
| **AI Learning Studio**         | `ai_conversations`, `ai_messages`, `ai_explanations`, `ai_usage_ledger`                                                     | Stores multi-turn sessions, mode (`concept`, `eli5`, `deep-dive`, `socratic`), structured visual/diagram JSON, token counts, and cost attribution.                            |
| **AI Video Studio**            | `video_jobs`, `video_assets`, `video_history`                                                                               | Async state machine (`queued` -> `scripting` -> `rendering` -> `ready` \| `failed`), signed Storage URLs, transcript/chapter metadata.                                        |
| **Practice & Problem Solving** | `questions`, `problem_sessions`, `problem_steps`, `practice_attempts`, `hint_usages`                                        | Supports multi-step guided solving, symbolic/numeric/MCQ verification, error taxonomy tags, and mastery updates.                                                              |
| **Knowledge Graph & Gaps**     | `concepts`, `concept_prerequisites`, `user_concept_mastery`, `knowledge_gaps`                                               | Models prerequisite DAG; aggregates quiz/problem failures into prioritized gap nodes and recommended remediation actions.                                                     |
| **Library & Revision**         | `library_items`, `collections`, `revision_decks`, `flashcards`, `revision_reviews`                                          | Saves AI explanations, notes, videos, and problem solutions; spaced-repetition (`SM-2` / `FSRS`-like `next_review_at`, `ease_factor`, `interval_days`).                       |
| **Virtual Labs & Playground**  | `lab_templates`, `lab_runs`, `lab_snapshots`, `puzzle_templates`, `puzzle_attempts`                                         | Stores experiment parameters, measurements, observations, daily/logic puzzle attempts, and scores.                                                                            |
| **Doubt Hub & Moderation**     | `doubts`, `doubt_answers`, `doubt_votes`, `content_reports`, `moderation_actions`                                           | Q&A threads linked to subject/lesson, accepted answers, report queue, automated pre-moderation flags, and audit-logged moderator actions.                                     |
| **Guilds & Gamification**      | `guilds`, `guild_members`, `guild_challenges`, `challenge_contributions`, `exp_events`, `achievements`, `user_achievements` | Append-only `exp_events` ledger (prevents race conditions/tampering); server-computed levels; materialized or cached leaderboard views.                                       |
| **Notifications & Admin**      | `notifications`, `notification_preferences`, `audit_logs`, `feature_flags`, `system_announcements`                          | Real-time in-app notifications, admin audit trail, and runtime AI/feature kill switches.                                                                                      |

---

## 6. AI Integration Architecture

- **Gateway & Secret Isolation:**
  - Keep all model calls on the server side (TanStack Start `serverFn` / API routes or Supabase Edge Functions).
  - Use **Lovable AI Gateway** (`LOVABLE_API_KEY` server-side secret, per `AGENTS.md`) or a unified server AI adapter so models can be swapped cleanly without changing frontend contracts.
  - **Never** import `LOVABLE_API_KEY` or provider keys in `src/features/*`, `src/components/*`, or `VITE_*` variables.
- **Pedagogical Prompt Architecture:**
  - System prompts separated by studio mode:
    - _AI Learning Studio:_ Socratic scaffolding, conceptual intuition ("the why"), structured JSON output (explanation + misconception check + concept links + visual spec).
    - _Problem-Solving Studio:_ Step-by-step hint progression (never dumping final answers immediately unless explicitly unlocked after attempt).
    - _Knowledge Gap Analyzer:_ Structured diagnostic prompt mapping wrong steps to prerequisite concepts.
    - _AI Video Studio:_ Script -> scene/storyboard JSON -> deterministic renderer (Manim/Remotion) -> MP4 upload to Storage (never executing raw LLM-generated code directly on shared infrastructure without container isolation).
- **Streaming & Reliability:**
  - Stream AI Learning Studio responses over SSE / HTTP streaming for low perceived latency, while persisting finalized messages + token usage server-side on stream completion.
  - Enforce Zod validation on structured AI outputs (diagrams, quizzes, video storyboards) with safe fallback rendering.

---

## 7. API & Service Architecture

- **Typed RPC via TanStack Start `createServerFn`:**
  - Primary API layer for the frontend, giving end-to-end TypeScript inference, automatic CSRF protection (`csrfMiddleware` in `src/start.ts`), and Zod input validation.
- **HTTP Webhook / REST Routes (`src/routes/api/*`):**
  - Needed only for external callbacks (e.g., async Video Render Worker completion webhook verified via HMAC signature, OAuth callbacks if custom, or health checks).
- **Client Service Adapters (`src/services/*.ts`):**
  - Wrap `serverFn` calls and map errors/unconfigured states into `ServiceResult<T>` (`success` | `unavailable` | `error`), consumed by TanStack Query hooks (`useQuery`, `useMutation`) with optimistic updates only where safe.

---

## 8. User Roles, Permissions, Course & Class Access Control

### 8.1 Role Hierarchy (`user_roles`)

| Role                 | Capabilities                                                                                                                                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `student`            | Access personal workspace, enrolled/public courses, AI studios (within quota), Doubt Hub, Guilds, Library, Revision, Labs, Playground.                                                                       |
| `mentor` / `teacher` | All student capabilities (optional) + create/manage assigned `classes`, assign courses/challenges to their classes, view aggregate progress of enrolled students in their classes, verify Doubt Hub answers. |
| `moderator`          | Review `content_reports`, hide/flag inappropriate doubts/answers/guild messages, mute/warn users, view moderation queue (no access to billing/system secrets).                                               |
| `admin`              | Manage courses, curricula, global feature flags, AI quotas, user roles, institution/class provisioning, and view platform analytics + audit logs.                                                            |

### 8.2 Course Access Restrictions (`course_access_rules`)

Courses support composable access policies evaluated server-side AND in PostgreSQL RLS:

- `public`: Visible and enrollable by all authenticated students.
- `grade_board_scoped`: Matched against `academic_profiles` (e.g., Grade 10 / CBSE / Physics).
- `class_only`: Accessible only to active members of specified `class_id`s.
- `invite_code` / `enrollment_gated`: Requires valid enrollment row or verified join code (rate-limited).
- `draft` / `archived`: Hidden from students; visible only to `admin` / owning `teacher`.

### 8.3 Class-Based Access Control (CBAC)

- `classes` belong to an optional `institution_id` and have an owner `teacher_id` + rotating `join_code`.
- **Strict Tenant/Class Isolation:**
  - Students can view class announcements, class-restricted courses, and class leaderboards **only** for classes where `(user_id, class_id)` exists with `status = 'active'` in `class_enrollments`.
  - Teachers can view student mastery/gap metrics **only** for students enrolled in classes they teach (`classes.teacher_id = auth.uid()`), never arbitrary users platform-wide.

---

## 9. AI Usage & Cost Management

1. **Per-User Tiered Quotas (`ai_usage_ledger`):**
   - Daily/monthly token & request budgets per user (e.g., separate counters for text tutor turns, problem hint generations, and expensive video render minutes).
   - Server-side atomic quota reservation/check _before_ calling Lovable AI Gateway.
2. **Model Tier Routing:**
   - Fast/low-cost models for intent classification, flashcard generation, and simple hints.
   - Higher-reasoning models only for complex multi-step derivations, gap diagnostics, and video script generation.
3. **Caching & Deduplication:**
   - Cache canonical concept explanations, curriculum problem hints, and shared AI Video assets by `(lesson_id / concept_id, level, mode)` so multiple students asking the same textbook question reuse validated explanations instead of paying per request.
4. **Hard Safeguards:**
   - Per-request `max_tokens` and input character limits, per-minute sliding-window rate limits, and an admin `feature_flags` circuit breaker to pause expensive AI endpoints if spend spikes.

---

## 10. Security, Privacy & Student Safety

### 10.1 Application & Data Security

- **Zero Client Secrets:** `LOVABLE_API_KEY`, Supabase `service_role` key, and webhook signing secrets stay strictly in server/worker environment variables.
- **Defense-in-Depth AuthZ:** Every server function validates input with Zod, verifies JWT session, checks role/ownership, and relies on PostgreSQL RLS as the final enforcement layer.
- **CSRF & Headers:** Keep TanStack Start `csrfMiddleware` active; configure `public/_headers` with `Content-Security-Policy` (restricting `script-src`, `style-src`, `connect-src`), `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `X-Content-Type-Options: nosniff`.
- **XSS Prevention:** Sanitize/escape all Markdown/LaTeX/SVG rendered from AI or Doubt Hub users (never inject raw HTML or unsanitized CSS into `ChartStyle` or DOM).
- **Signed Media Access:** Private student uploads (problem photos, generated videos) stored in private Supabase Storage buckets accessed via short-lived signed URLs after ownership check.

### 10.2 Privacy (Educational Data Minimization)

- Collect only essential profile attributes (display name, academic grade/board, learning preferences). Avoid collecting unnecessary PII (phone numbers, home addresses, national IDs).
- **COPPA / Teen Privacy Awareness:** Default student profiles to private; expose only display handle/avatar inside Guilds and leaderboards (opt-in or class-scoped). Never expose email addresses to peers or teachers outside verified admin/institution scopes.
- **AI Privacy:** Strip PII before sending prompts to external LLM gateways; provide user-controlled data export and account/conversation deletion (`ON DELETE CASCADE` / anonymized audit retention).

### 10.3 Student Safety & Pedagogical Guardrails

- **Prompt Injection & Content Moderation:** Pre-screen user inputs and post-screen AI/Doubt Hub outputs for self-harm, harassment, hate speech, sexual content, and PII leakage.
- **Doubt Hub & Guild Safety:**
  - Profanity/toxicity automated filter before publishing; new accounts subject to tighter rate limits.
  - One-click `"Report"` button on every doubt, answer, and guild message feeding the `content_reports` moderator queue.
  - No unmoderated direct private messaging (DMs) between arbitrary minors; keep collaboration structured inside moderated Doubt Hub threads and Guild challenges.
- **Academic Integrity:** Problem-Solving Studio defaults to hint-first guidance rather than instant homework dumping, and clearly distinguishes AI-generated explanations from verified curriculum material.

---

## 11. Deployment Architecture

- **Frontend + Edge BFF:** Deployed via Nitro (`cloudflare-module` preset already configured in `vite.config.ts`) / Lovable hosting with preview branches and environment-scoped secrets (`staging` vs `production`).
- **Database, Auth, Storage, Realtime:** Managed Supabase project (separate `staging` and `production` projects).
- **Async Video Rendering Service (Phase 11+):** Lightweight containerized worker (e.g., Fly.io / Cloud Run / Railway) pulling signed jobs from a queue (`video_jobs`), running deterministic scene rendering, uploading MP4s to Supabase Storage, and posting HMAC-signed completion webhooks to `/api/webhooks/video-complete`.
- **Observability:** Structured server logs (preserving `src/lib/error-capture.ts` + `lovable-error-reporting.ts`), AI latency/token metrics, and error alerting.

---

## 12. Testing Strategy

| Level                                 | Scope                                                                                                                                                          | Tools                                                           |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| **Unit Tests**                        | Pure domain logic: `searchModules`, mastery calculation, EXP/level math, spaced-repetition scheduling, Zod schemas, prompt builders, quota calculators         | Vitest                                                          |
| **Component & Route Tests**           | WorkspaceShell interactions, active route states, forms, guarded route redirects, mocked `ServiceResult` states (`loading`, `unavailable`, `error`, `success`) | Vitest + `@testing-library/react` + `jsdom`                     |
| **Database & RLS Tests**              | Verify students cannot read/mutate other students' conversations, gaps, notifications, or restricted class courses                                             | Supabase local / pgTAP / integration test suite against test DB |
| **Server Function Integration Tests** | Auth enforcement, RBAC/CBAC rejection (`401`/`403`), rate limits, AI gateway mocking                                                                           | Vitest                                                          |
| **End-to-End (E2E) Tests**            | Critical user journeys (signup/login -> onboarding -> AI tutor -> practice -> gap -> revision -> doubt post -> admin flag) + mobile/desktop responsiveness     | Playwright                                                      |

---

## 13. Recommended Integration Sequence

1. **Foundation & Tooling Hygiene (Phase 1):** Fix existing lint/formatting baseline, add `.env.example`, configure server env validation, verify Supabase + AI Gateway connectivity.
2. **Auth, Profiles & Core Schema + RLS (Phases 2–3):** User auth, academic onboarding, RBAC (`user_roles`), class enrollments, and foundational RLS policies before any user data is written.
3. **Live Dashboard & Core AI Loop (Phases 4–6):** Connect `learningService` to real data, build AI Learning Studio with streaming + quotas, and persist conversations/saved items.
4. **Structured Learning & Mastery Loop (Phases 7–10):** Courses & progression -> Problem-Solving Studio -> Knowledge Gap Analysis -> Library & Spaced-Repetition Revision (each feeds the next).
5. **Rich Interactive & Async Media (Phases 11–13):** AI Video Studio (deferred until async worker + storage + quotas exist), Virtual Labs, and Brain Playground.
6. **Community, Gamification & Operations (Phases 14–17):** Doubt Hub with moderation-first controls -> Guilds & append-only EXP/Achievements -> Notifications -> Admin Analytics & Management.
7. **Hardening & Launch Audit (Phase 18):** Full security, RLS, load, accessibility, and deployment readiness verification.
