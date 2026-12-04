# CurioX — 18-Phase Backend Implementation Plan

> **Baseline:** Preserves the Phase 0 TanStack Start + Vite + Nitro (`cloudflare-module`) + React 19 + Tailwind CSS v4 architecture.  
> **Rule from `AGENTS.md`:** Keep `/app` as the authenticated layout shell (`Outlet`), avoid exposing unbuilt routes prematurely, keep `LOVABLE_API_KEY` and service secrets off the client, and coordinate database schema/migration updates through Lovable when Lovable Cloud is connected.

---

## Sequence & Dependency Rationale

The 18-phase sequence below follows the prioritized order with **two architectural notes**:

1. **Phases 2 & 3 Coupling (Auth/Profiles + Core RLS):** Creating user profiles in Phase 2 requires the `profiles`, `academic_profiles`, and `user_roles` tables plus initial Row-Level Security (RLS) policies to exist first. Therefore, **Phase 2 establishes the core auth/profile tables and baseline RLS**, while **Phase 3 completes the full domain schema, role/class authorization policies, and automated RLS test harness** before feature data is introduced.
2. **Alignment with `src/config/modules.ts`:** The current frontend metadata (`src/config/modules.ts`) labels AI Video Studio as Phase 6 and Knowledge Map as Phase 7. In this backend plan, **AI Video Studio is intentionally placed at Phase 11** (after AI quotas, Library storage, and core learning loops exist) because video rendering requires async job queues, external render workers outside Cloudflare Workers, and strict cost controls. `src/config/modules.ts` `phase` numbers and `ModuleDialog` flags should be updated as each phase ships.

---

## Phase 1 — Backend Foundation and Environment Configuration

- **Objective:** Prepare clean environment management, server-only configuration validation, formatting hygiene, and service/client scaffolding without breaking Phase 0.
- **Features:**
  - Fix the 86 existing `prettier/prettier` lint errors (`npm run format`) and inspect ESLint config so CI checks start green.
  - Create `.env.example` documenting required server vs public env vars (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `LOVABLE_API_KEY`, `APP_BASE_URL`).
  - Add server-side Zod env validator (`src/lib/env.server.ts`) and typed Supabase client factories (`src/lib/supabase.server.ts`, `src/lib/supabase.client.ts`).
  - Mount `<Toaster />` (`sonner`) and `<TooltipProvider>` in `src/routes/__root.tsx`; wire `/api/health` server check.
- **Files Likely to Be Modified:** `.env.example` (new), `src/lib/env.server.ts` (new), `src/lib/supabase.server.ts` (new), `src/lib/supabase.client.ts` (new), `src/routes/__root.tsx`, `src/start.ts`, existing formatted files via Prettier.
- **Dependencies:** Supabase project credentials; Lovable AI Gateway secret configured in server environment; decision on `bun` vs `npm` standardization.
- **Risks:** Exposing server secrets via `VITE_*` prefix; breaking Cloudflare Worker bundle with Node-only imports (`fs`, `net`).
- **Security Requirements:** Verify `.gitignore` excludes `.env*` / `.dev.vars`; ensure `SUPABASE_SERVICE_ROLE_KEY` and `LOVABLE_API_KEY` are only imported in `*.server.ts` files.
- **Testing Requirements:** `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build`, and health endpoint verification.
- **Acceptance Criteria:** Build, lint, typecheck, and tests all pass with 0 errors; `/api/health` reports configured status without leaking secrets.

---

## Phase 2 — Authentication and User Profiles

- **Objective:** Enable real user sign-up, login, session persistence across SSR/client, and student academic onboarding.
- **Features:**
  - Auth routes: `/login`, `/signup`, `/reset-password` (or `/auth/*`).
  - Protected `/app` layout guard in `src/routes/app.tsx` (`beforeLoad` redirecting unauthenticated users).
  - Baseline `profiles`, `academic_profiles`, and `user_roles` schema + initial self-access RLS (via Lovable/Supabase migration workflow).
  - Academic profile & onboarding flow (`/app/onboarding` + `/app/profile`): grade/level, curriculum/board, preferred subjects, learning goals, and appearance theme toggle (`.light` / `.dark` already defined in `src/styles.css`).
  - Update `WorkspaceShell` profile card & topbar avatar from `"Guest explorer"` to live user profile + sign-out action.
- **Files Likely to Be Modified:** `src/start.ts` (attach auth middleware), `src/routes/app.tsx`, `src/routes/login.tsx` (new), `src/routes/signup.tsx` (new), `src/routes/app.profile.tsx` (new), `src/features/auth/*` (new), `src/features/profile/*` (new), `src/services/auth.ts` (new), `src/components/layout/workspace-shell.tsx`.
- **Dependencies:** Phase 1, Supabase Auth configuration (email confirmation & OAuth redirect URLs).
- **Risks:** SSR hydration mismatch on session state; cross-request session caching if module-level state is used.
- **Security Requirements:** HttpOnly secure session cookies or verified JWT bearer propagation; never accept `user_id` or `role` from client payloads; password strength + auth rate limiting.
- **Testing Requirements:** Auth redirect tests (unauthenticated `/app/dashboard` -> `/login`), login/signup validation tests, SSR session isolation test.
- **Acceptance Criteria:** Users can sign up, verify email, log in/out, persist academic preferences across page reloads, and cannot access `/app/*` when signed out.

---

## Phase 3 — Database Schema and Authorization Policies

- **Objective:** Establish the full relational data model, indexes, role-based access control (RBAC), class-based access control (CBAC), and RLS policies before feature data flows.
- **Features:**
  - Complete SQL schema via Lovable/Supabase migrations for all core domains (`classes`, `class_enrollments`, `courses`, `course_access_rules`, `ai_conversations`, `questions`, `concepts`, `library_items`, `doubts`, `guilds`, `exp_events`, `notifications`, `audit_logs`).
  - Reusable SQL helper functions (`has_role(uid, role)`, `is_class_member(uid, class_id)`, `can_access_course(uid, course_id)`).
  - Server-side authorization guard helpers (`requireAuth`, `requireRole`, `requireClassAccess`) for TanStack Start `createServerFn`.
- **Files Likely to Be Modified:** `supabase/migrations/*` (managed via Lovable per `AGENTS.md`), `src/types/database.ts` (generated/typed), `src/lib/authz.server.ts` (new), `src/types/*`.
- **Dependencies:** Phase 2 (`auth.users`, `profiles`, `user_roles`).
- **Risks:** Overly permissive RLS policies (`USING (true)`) or circular RLS joins causing Postgres performance degradation.
- **Security Requirements:** Default-deny RLS enabled on every table in `public` schema; separate `user_roles` table; `exp_events` and `audit_logs` locked against client writes.
- **Testing Requirements:** Automated RLS policy integration tests asserting cross-student isolation, cross-class isolation, and unauthorized role rejection (`403`).
- **Acceptance Criteria:** Every table has RLS enabled and tested; server authorization helpers reject unauthenticated/unauthorized calls consistently.

---

## Phase 4 — Student Dashboard Integration

- **Objective:** Replace Phase 0 static dashboard placeholders with real personalized student data and live navigation.
- **Features:**
  - Connect `src/services/learning.ts` to real Supabase queries via server functions (`listSessions`, recent activity, active courses, daily goal/streak summary).
  - Update `src/features/workspace/workspace.tsx` to use TanStack Query (`useQuery`) with `LoadingState`, `ErrorState`, and `EmptyState`.
  - Make sidebar navigation (`Overview` + implemented modules) router-active via `useMatchRoute`, and upgrade `.workspace-switch` into a functional Personal / Class context selector.
  - Wire global search (`Cmd/Ctrl+K` + search modal) to query both modules and live student content/courses.
- **Files Likely to Be Modified:** `src/services/learning.ts`, `src/types/learning.ts`, `src/features/workspace/workspace.tsx`, `src/components/layout/workspace-shell.tsx`, `src/routes/app.dashboard.tsx`.
- **Dependencies:** Phases 2–3.
- **Risks:** N+1 queries slowing dashboard SSR; exposing unbuilt module routes prematurely.
- **Security Requirements:** Dashboard queries scoped strictly to `auth.uid()`; unbuilt modules continue showing availability dialog rather than broken routes.
- **Testing Requirements:** Vitest + React Testing Library tests covering `loading`, `empty`, `error`, and `success` dashboard states.
- **Acceptance Criteria:** Logged-in students see their own real recent learning sessions and active context; new accounts gracefully show an empty state without fake data.

---

## Phase 5 — AI Learning Studio

- **Objective:** Deliver the core interactive AI tutor ("Understand the why, not just the what") routed through `/app/learn`.
- **Features:**
  - New route `src/routes/app.learn.tsx` and feature module `src/features/learn/*`.
  - Modes: Concept Explorer ("Why?"), ELI5/Intuition, Visual/Analogy Breakdown, and Socratic Check.
  - Streaming response endpoint using Lovable AI Gateway (`LOVABLE_API_KEY` server-side).
  - Structured educational output rendering (concept summary, key formulas/LaTeX, follow-up prompts, misconception alerts).
  - Per-user daily/monthly AI quota enforcement & `ai_usage_ledger` logging.
- **Files Likely to Be Modified:** `src/routes/app.learn.tsx` (new), `src/routes/api/ai/learn.ts` (new), `src/features/learn/*` (new), `src/services/ai-studio.ts` (new), `src/lib/ai-gateway.server.ts` (new), `src/lib/rate-limit.server.ts` (new), `src/config/modules.ts`, `src/components/layout/workspace-shell.tsx`.
- **Dependencies:** Phases 1–4, Lovable AI Gateway connectivity.
- **Risks:** Unbounded token costs; prompt injection; XSS from Markdown/LaTeX rendering; Cloudflare Worker request timeout on slow responses.
- **Security Requirements:** Strict server-side quota check before LLM call; input length & rate limits; sanitized Markdown/LaTeX rendering (no raw HTML injection); prompt safety filtering.
- **Testing Requirements:** Unit tests for quota & prompt builders; mocked streaming tests; unauthorized/quota-exceeded server tests (`429`/`401`).
- **Acceptance Criteria:** Authenticated students can ask concept questions, receive streamed structured explanations, and hit clean quota feedback when limits are reached.

---

## Phase 6 — AI Conversation History and Saved Content

- **Objective:** Persist AI Learning Studio threads, searchable past explanations, and bookmarkable insights.
- **Features:**
  - Persist `ai_conversations` and `ai_messages` automatically during/after AI Learning Studio turns.
  - Conversation sidebar/history drawer (rename, resume, archive, delete conversation).
  - "Save Explanation" action creating structured `ai_explanations` cards linked to subjects/topics and feeding `"Your recent discoveries"` on `/app/dashboard`.
- **Files Likely to Be Modified:** `src/routes/app.learn.tsx` (and optional `src/routes/app.learn.$conversationId.tsx`), `src/features/learn/*`, `src/services/ai-studio.ts`, `src/services/learning.ts`.
- **Dependencies:** Phase 5.
- **Risks:** Partial message persistence if SSE stream disconnects mid-turn; large conversation payloads degrading context & latency.
- **Security Requirements:** Ownership RLS (`user_id = auth.uid()`) on conversations and messages; cascade delete for user privacy compliance.
- **Testing Requirements:** Integration tests verifying persistence, resume by `conversationId`, deletion, and cross-user read denial.
- **Acceptance Criteria:** Students can leave and resume any prior AI conversation, see saved explanations, and permanently delete threads.

---

## Phase 7 — Courses and Learning Progression

- **Objective:** Introduce structured courses, learning paths, enrollments, and granular lesson progression.
- **Features:**
  - Routes: `src/routes/app.courses.tsx` and `src/routes/app.courses.$courseId.tsx`.
  - Course catalog filtered by student grade/board (`academic_profiles`), search, and access rules (`public`, `class_only`, `grade_board_scoped`).
  - Course enrollment & lesson player (concept text, embedded AI tutor launch, progress state transitions: `not-started` -> `learning` -> `practising` -> `developing` -> `mastered`).
  - Automatic progress percentage calculation and "Continue learning" card on `/app/dashboard`.
- **Files Likely to Be Modified:** `src/routes/app.courses.tsx` (new), `src/routes/app.courses.$courseId.tsx` (new), `src/features/courses/*` (new), `src/services/courses.ts` (new), `src/config/modules.ts`, `src/features/workspace/workspace.tsx`.
- **Dependencies:** Phases 3, 4, 5.
- **Risks:** Students bypassing class/enrollment restrictions via direct URL `/app/courses/$courseId`.
- **Security Requirements:** Enforce `can_access_course(auth.uid(), course_id)` in both server loaders/functions and PostgreSQL RLS.
- **Testing Requirements:** Access control tests (enrolled vs non-enrolled vs wrong-class student), progression state transition tests.
- **Acceptance Criteria:** Students see only permitted courses, can enroll in eligible paths, track lesson completion, and resume from their exact step.

---

## Phase 8 — Practice and Problem-Solving Studio

- **Objective:** Build interactive step-by-step problem solving and adaptive practice sessions (`/app/problems`).
- **Features:**
  - Route `src/routes/app.problems.tsx` and `src/features/problems/*`.
  - Question bank support (MCQ, numeric/formula, short structured steps) tagged by subject, difficulty, and `concept_id`.
  - Guided Problem-Solving Studio: student submits intermediate steps, requests Socratic AI hints (`hint_usages` tracked), and receives step-level feedback rather than instant answer dumps.
  - Recording `practice_attempts` and updating `user_concept_mastery`.
- **Files Likely to Be Modified:** `src/routes/app.problems.tsx` (new), `src/features/problems/*` (new), `src/services/practice.ts` (new), `src/lib/grading.server.ts` (new), `src/config/modules.ts`.
- **Dependencies:** Phases 5, 7.
- **Risks:** Client-side answer leakage in API responses; AI hallucinating wrong math/grading answers.
- **Security Requirements:** Never return `correct_answer` or solution key in question-fetch payloads before submission; verify answers server-side; rate-limit hint requests.
- **Testing Requirements:** Unit tests for deterministic grading & mastery delta math; integration test verifying answer keys are stripped from pre-submission responses.
- **Acceptance Criteria:** Students can solve curated and AI-assisted practice problems step-by-step with persisted attempt history and server-verified scoring.

---

## Phase 9 — Knowledge Gap Analysis

- **Objective:** Turn practice performance and learning activity into a visual Knowledge Map and actionable remediation plan (`/app/map`).
- **Features:**
  - Route `src/routes/app.map.tsx` and `src/features/knowledge-map/*`.
  - Prerequisite concept graph (`concepts` + `concept_prerequisites`) showing mastery levels per topic (`LearningState` color tokens).
  - Automated gap detection engine: identifies weak prerequisites when a student misses dependent questions, generates `knowledge_gaps` records, and links directly to targeted AI Learning Studio or Practice drills.
- **Files Likely to Be Modified:** `src/routes/app.map.tsx` (new), `src/features/knowledge-map/*` (new), `src/services/knowledge-map.ts` (new), `src/lib/gap-engine.server.ts` (new), `src/config/modules.ts`.
- **Dependencies:** Phases 7, 8 (`practice_attempts`, `concepts`, `user_concept_mastery`).
- **Risks:** Cyclic prerequisite graphs breaking traversal; noisy gap alerts from a single accidental typo.
- **Security Requirements:** Ensure teacher class-level gap views strictly verify `classes.teacher_id = auth.uid()` and active student enrollment; validate `ChartStyle` inputs if using Recharts.
- **Testing Requirements:** Unit tests for DAG traversal, cycle prevention, and mastery-decay/gap-scoring heuristics.
- **Acceptance Criteria:** Students see an accurate map of mastered vs developing vs gap concepts and can launch one-click remediation sessions.

---

## Phase 10 — Library and Revision

- **Objective:** Give students a personal knowledge repository and spaced-repetition revision system (`/app/library`).
- **Features:**
  - Route `src/routes/app.library.tsx` and `src/features/library/*`.
  - Save notes, AI explanations, problem solutions, and course takeaways into `collections` and `library_items` with full-text + `pgvector` semantic search.
  - Revision Studio tab: auto-generate or create flashcards (`revision_decks`, `flashcards`) and run spaced-repetition review sessions (`next_review_at`, `interval_days`, `ease_factor`).
- **Files Likely to Be Modified:** `src/routes/app.library.tsx` (new), `src/features/library/*` (new), `src/services/library.ts` (new), `src/lib/spaced-repetition.ts` (new), `src/config/modules.ts`.
- **Dependencies:** Phases 6, 8, 9 (`pgvector` enabled in Postgres).
- **Risks:** Duplicate saved items; slow embedding generation blocking UI saves.
- **Security Requirements:** Strict owner-only RLS on personal notes/decks; sanitize uploaded/pasted rich notes; validate file attachments (MIME + size limits) if notes include uploads.
- **Testing Requirements:** Unit tests for spaced-repetition interval scheduling; search and CRUD integration tests.
- **Acceptance Criteria:** Students can bookmark learning artifacts from AI Studio/Practice, search their library, and complete due spaced-repetition flashcard reviews.

---

## Phase 11 — AI Video Studio Integration

- **Objective:** Generate, queue, stream, and archive short conceptual explainer videos (`/app/video`) without blocking edge workers.
- **Features:**
  - Route `src/routes/app.video.tsx` and `src/features/video/*`.
  - Video brief builder (topic, grade level, visual style) -> LLM generates validated storyboard JSON -> dispatches async `video_jobs` entry to external rendering worker.
  - Real-time job progress polling/subscription (`queued` -> `scripting` -> `rendering` -> `ready` | `failed`), signed MP4 playback, interactive transcript/chapters, and `video_history` gallery + save-to-Library action.
- **Files Likely to Be Modified:** `src/routes/app.video.tsx` (new), `src/routes/api/webhooks/video-complete.ts` (new), `src/features/video/*` (new), `src/services/video.ts` (new), external `workers/video-renderer/` service, `src/config/modules.ts`.
- **Dependencies:** Phases 5, 10, Supabase Storage bucket, external containerized rendering worker (Cloud Run / Fly.io), strict video quota config.
- **Risks:** High compute cost & abuse; Cloudflare Worker timeout if attempted inline; arbitrary code execution if LLM scripts run unsandboxed.
- **Security Requirements:** Strict per-user video generation quotas; deterministic JSON-to-template rendering (never execute raw LLM Python/JS on host); HMAC-SHA256 verification on render-completion webhooks; private Storage bucket with short-lived signed URLs.
- **Testing Requirements:** State-machine transition tests, webhook HMAC signature rejection tests, quota enforcement tests, mocked job lifecycle UI tests.
- **Acceptance Criteria:** Students can request a concept video, track rendering status, play completed videos from history, and failed jobs refund quota cleanly.

---

## Phase 12 — Virtual Labs

- **Objective:** Provide interactive, experiment-driven Virtual Labs with persisted observations and AI-assisted lab reflection (`/app/labs`).
- **Features:**
  - Route `src/routes/app.labs.tsx` and `src/features/labs/*`.
  - Client-side interactive simulations (e.g., physics/chemistry/math parameter canvases) driven by server-defined `lab_templates`.
  - Save `lab_runs` and `lab_snapshots` (parameters, recorded measurements, hypotheses, conclusions) to student history and Library.
- **Files Likely to Be Modified:** `src/routes/app.labs.tsx` (new), `src/features/labs/*` (new), `src/services/labs.ts` (new), `src/config/modules.ts`.
- **Dependencies:** Phases 4, 7, 10.
- **Risks:** Heavy canvas/WebGL bundles slowing initial page load; invalid JSON parameters corrupting saved runs.
- **Security Requirements:** Validate experiment payload schemas with Zod before persisting; lazy-load simulation engines per route; no unsafe `eval()` on lab formulas.
- **Testing Requirements:** Simulation math unit tests, save/restore `lab_runs` integration tests, mobile viewport interaction checks.
- **Acceptance Criteria:** Students can run virtual experiments, adjust variables, save lab snapshots, and resume or review past observations.

---

## Phase 13 — Brain Playground

- **Objective:** Launch short cognitive, logic, and conceptual puzzles (`/app/playground`) tied to daily streaks and curiosity rewards.
- **Features:**
  - Route `src/routes/app.playground.tsx` and `src/features/playground/*`.
  - Daily challenge rotation & puzzle modes (pattern recognition, logic deduction, rapid estimation, concept connections).
  - Server-side answer verification, streak tracking, and personal best analytics.
- **Files Likely to Be Modified:** `src/routes/app.playground.tsx` (new), `src/features/playground/*` (new), `src/services/playground.ts` (new), `src/config/modules.ts`.
- **Dependencies:** Phases 3, 4.
- **Risks:** Client-side score manipulation or replay-farming EXP.
- **Security Requirements:** Verify puzzle solutions server-side; idempotent completion keys (`(user_id, puzzle_id, challenge_date)`) preventing duplicate reward farming.
- **Testing Requirements:** Server verification & duplicate-submission idempotency tests.
- **Acceptance Criteria:** Students can complete daily/practice puzzles with verified scoring and no duplicate reward exploits.

---

## Phase 14 — Doubt Hub and Moderation

- **Objective:** Build a safe peer + AI-assisted Q&A community (`/app/doubts`) with proactive moderation and reporting.
- **Features:**
  - Route `src/routes/app.doubts.tsx` (and `$doubtId.tsx`), `src/features/doubts/*`.
  - Ask doubts tagged by subject/course/concept; receive structured peer answers, mentor-verified badges, and optional AI initial draft explanation (clearly labeled as AI).
  - Voting (`doubt_votes`), accepted answer marking, automated pre-publish safety filter, `"Report"` workflow (`content_reports`), and moderator takedown/warn actions (`moderation_actions`).
- **Files Likely to Be Modified:** `src/routes/app.doubts.tsx` (new), `src/features/doubts/*` (new), `src/services/doubts.ts` (new), `src/lib/moderation.server.ts` (new), `src/config/modules.ts`.
- **Dependencies:** Phases 3, 5, 7.
- **Risks:** Harmful/abusive content, spam, PII sharing by minors, XSS in user-authored posts.
- **Security Requirements:** Automated toxicity/PII screening before publish; strict HTML/Markdown sanitization; rate limits on new accounts; soft-delete + immutable `moderation_actions` audit trail; no unmoderated DMs.
- **Testing Requirements:** Content sanitization/XSS tests, moderation role enforcement tests, report-and-hide workflow tests.
- **Acceptance Criteria:** Students can post and answer academic doubts safely; flagged posts hide pending review and moderators can resolve reports with full audit logs.

---

## Phase 15 — Guilds and Gamification

- **Objective:** Implement collaborative Learning Guilds, group challenges, server-verified EXP, levels, achievements, and scoped leaderboards (`/app/guilds`, `/app/achievements`).
- **Features:**
  - Routes `src/routes/app.guilds.tsx` and `src/routes/app.achievements.tsx`.
  - Guild creation/joining (by invite code or class scope), shared `guild_challenges` (e.g., collective practice/revision goals), and `challenge_contributions`.
  - Append-only `exp_events` ledger triggered strictly server-side from completed learning milestones (lessons, mastery, problem sets, verified doubt answers, playground challenges).
  - Deterministic level curve, `achievements` unlocking, and privacy-safe leaderboards (class/guild-scoped with display handles only).
- **Files Likely to Be Modified:** `src/routes/app.guilds.tsx` (new), `src/routes/app.achievements.tsx` (new), `src/features/guilds/*` (new), `src/features/achievements/*` (new), `src/services/gamification.ts` (new), `src/lib/exp.server.ts` (new), `src/config/modules.ts`.
- **Dependencies:** Phases 7, 8, 13, 14.
- **Risks:** Client-forged EXP requests; race conditions on level/achievement unlocks; toxic leaderboard comparisons or PII exposure.
- **Security Requirements:** Clients have **zero** write access to `exp_events`, `user_achievements`, or level totals; idempotency keys on every EXP award; student-controlled leaderboard visibility / handle-only display.
- **Testing Requirements:** Concurrency/idempotency tests for EXP & achievement awards; privilege check tests preventing direct EXP tampering.
- **Acceptance Criteria:** Genuine learning actions award accurate EXP, unlock achievements once, advance guild challenges, and display scoped leaderboards safely.

---

## Phase 16 — Notifications

- **Objective:** Deliver real-time and actionable notifications across learning reminders, doubt answers, guild milestones, video completion, and moderation updates.
- **Features:**
  - Wire the existing Bell button in `WorkspaceShell` (`src/components/layout/workspace-shell.tsx`) to live unread count badge, notification popover/panel, mark-as-read, mark-all-read, and `/app/notifications` preferences.
  - Server-side notification dispatcher triggered by domain events (doubt answered, video ready, revision due, achievement unlocked, teacher class announcement).
  - Optional Supabase Realtime subscription for live unread badge updates.
- **Files Likely to Be Modified:** `src/components/layout/workspace-shell.tsx`, `src/routes/app.notifications.tsx` (new), `src/features/notifications/*` (new), `src/services/notifications.ts` (new), `src/lib/notify.server.ts` (new).
- **Dependencies:** Phases 3, 11, 14, 15.
- **Risks:** Notification spam; leaking private titles/content via Realtime broadcast channels.
- **Security Requirements:** RLS scoping notifications strictly to `recipient_user_id = auth.uid()`; per-user channel authorization on Realtime subscriptions; user opt-out preferences.
- **Testing Requirements:** Delivery, unread count, mark-as-read, and cross-user isolation tests.
- **Acceptance Criteria:** Bell icon displays real unread count, clicking notifications navigates to target items, and preferences suppress opted-out categories.

---

## Phase 17 — Admin Functionality

- **Objective:** Provide secure administrative controls, curriculum management, moderation console, AI cost observability, and platform analytics (`/app/admin`).
- **Features:**
  - Protected route tree `src/routes/app.admin.tsx` + child sections (`users`, `courses`, `classes`, `moderation`, `ai-usage`, `analytics`).
  - Curriculum & course CRUD, class/institution provisioning, role assignment (`user_roles`), moderation queue resolution, AI token/cost dashboards (using existing `recharts` + `ChartContainer` safely), and runtime `feature_flags` kill switches.
  - Immutable `audit_logs` recording every admin/moderator action.
- **Files Likely to Be Modified:** `src/routes/app.admin.tsx` (new), `src/features/admin/*` (new), `src/services/admin.ts` (new), `src/components/layout/workspace-shell.tsx` (role-gated Admin nav section).
- **Dependencies:** Phases 3, 7, 14, 15, 16.
- **Risks:** Privilege escalation; admin UI leaking sensitive student PII; unguarded server functions.
- **Security Requirements:** Every `/app/admin` route loader and server function enforces `requireRole(['admin'])` (or `'moderator'` for moderation tab only); all mutations write to `audit_logs`; step-up/fresh session verification for role changes.
- **Testing Requirements:** Negative auth tests verifying `student` and `teacher` accounts receive `403` on all admin endpoints and are redirected from `/app/admin`.
- **Acceptance Criteria:** Admins can manage courses, classes, feature flags, moderation reports, and inspect AI usage/analytics with full audit logging.

---

## Phase 18 — Security, Testing, and Deployment Audit

- **Objective:** Perform a comprehensive pre-production verification across security, privacy, performance, accessibility, and deployment reliability.
- **Features:**
  - Full security review: OWASP Top 10 checklist, RLS audit across all tables, secret scanning, CSP/security header verification (`public/_headers`), AI prompt-injection & quota stress tests.
  - Automated E2E test suite (Playwright) covering critical student, teacher, moderator, and admin flows on desktop and mobile viewports.
  - Accessibility audit (keyboard navigation, ARIA roles, color contrast in `.dark` and `.light`, `prefers-reduced-motion`).
  - Staging soak test, database backup/restore drill, and production deployment runbook.
- **Files Likely to Be Modified:** `public/_headers` (new), `tests/e2e/*` (new), `docs/DEPLOYMENT_RUNBOOK.md` (new), `vite.config.ts` / `eslint.config.js` cleanup if needed.
- **Dependencies:** All Phases 1–17 completed.
- **Risks:** Regression across coupled modules; edge bundle size growth exceeding Cloudflare Worker limits.
- **Security Requirements:** Zero high/critical vulnerabilities in `npm audit`; 100% RLS coverage verified; rate limits and emergency AI circuit breakers tested live.
- **Testing Requirements:** Full CI pipeline (`lint`, `tsc --noEmit`, unit/integration tests, RLS tests, Playwright E2E, production `vite build` & preview smoke check).
- **Acceptance Criteria:** All automated suites pass, security & privacy checklists are signed off, staging matches production configuration, and rollback procedures are verified.
