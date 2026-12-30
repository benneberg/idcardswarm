# Civitas AI — Engineering Roadmap

This roadmap captures findings from a full repository code review of the client application, Express backend proxy, Firestore security rules, and documentation. Items are prioritized by user impact and risk.

> **Legend:** `[x]` Completed & verified · `[ ]` Planned / backlog

---

## P0 — Critical Bugs & Broken Flows

- [x] **Fix broken `WorkspaceInviteModal` role-update prop** (`src/App.tsx`): Change `onUpdateRole` to `onUpdateMemberRole` so collaborator role updates invoke `handleUpdateMemberRole`.
- [x] **Fix `ArchetypeSelector` wiring & duplicate render** (`src/App.tsx`): Pass `agents` and `userId` to the primary **Role Templates** selector and remove the duplicate no-op selector rendered inside the agent cards grid.
- [x] **Fix job execution lifecycle & Firestore sync** (`src/App.tsx`, `src/hooks/useSwarmManager.ts`, `src/components/SwarmBoard.tsx`): Persist `status: 'executing'` to Firestore when starting execution, add explicit **Start Execution**, **Cancel Run**, and **Retry Failed Task** controls, and validate `/api/swarm/decompose` responses (`res.ok` + array check).
- [x] **Fix task dependency ID remapping** (`src/hooks/useSwarmManager.ts`): Map LLM-generated snake_case task IDs to Firestore document IDs when writing decomposed tasks so DAG dependency resolution works reliably.
- [x] **Fix `runExecutionLoop` error recovery & token settlement bug** (`src/hooks/useSwarmManager.ts`): Mark tasks `'failed'` (with error summary) when `/api/swarm/execute` fails instead of leaving them stuck in `'in_progress'`, check `res.ok` on execute/evaluate calls, and settle reputation token wagers + dividends transactionally without overwriting prior deductions from stale closures.
- [x] **Fix `relationships` tenant filter & timestamp decay** (`src/hooks/useSwarmManager.ts`): Filter the `relationships` listener by `userId`, always store `userId` on new relationship documents, and safely parse Firestore `Timestamp` values in `runSocialLoop` so trust decay executes properly.
- [x] **Fix `handleRateTask` double-rating & RBAC guard** (`src/hooks/useSwarmManager.ts`): Enforce `orchestrate` permission, guard against double-rating inside the Firestore transaction, and compute level-ups when awarding review XP.
- [x] **Fix `AgentLog` critical bugs** (`src/components/AgentLog.tsx`): Fix broken JSX `className` syntax, replace non-existent top-level `tasks` collection write in **Quick Directive** with a valid `jobs/{jobId}/tasks/{taskId}` workflow, and replace safe Firestore timestamp parsing.
- [x] **Remove all `window.alert()` calls** (`src/hooks/useSwarmManager.ts`, `src/components/AgentLog.tsx`): Replace blocking browser alerts with a non-blocking editorial toast notification system (`src/components/ToastBanner.tsx`).
- [x] **Fix `PersonaCreator` mode selection & success feedback** (`src/components/PersonaCreator.tsx`, `src/App.tsx`): Add an explicit operational mode selector (`executor` / `critic` / `simulator`, defaulting to `executor`) so forged agents can participate directly in Task Swarms, and trigger a toast on creation.
- [x] **Align `getLifecycleStage` with UI & succession checks** (`src/lib/utils.ts`): Return `'initialization' | 'learning' | 'collaboration' | 'leadership' | 'mentorship' | 'legacy'` so agents progressing past level 10 properly unlock succession (**Initialize Heir**) and match `SummaryDashboard` stage bars.

---

## P1 — Live Telemetry & Core Feature Completeness

- [x] **Replace hardcoded telemetry in `SummaryDashboard`** (`src/components/SummaryDashboard.tsx`): Compute **Innovation Signal**, **Trust Density**, **Conflict Rate**, and **Mentorship Ratio** from live `agents`, `relationships`, and `tasks`; rename `Active Institutions` to `Active Jobs`; bind metric progress bars to real percentages.
- [x] **Replace hardcoded data in `SwarmVisualizer`** (`src/components/SwarmVisualizer.tsx`): Derive live **Trust Density** from actual relationship edges, connect the **Flux Frequency** slider to D3 simulation `velocityDecay` / energy, fix Firestore timestamp formatting in Transaction History, and tighten TypeScript prop types.
- [x] **Wire `BenchmarkLab` actions & historical runs** (`src/components/BenchmarkLab.tsx`, `src/App.tsx`): Make **Initialize Run** pre-load the scenario's goal and recommended agents in Task Swarm, render past simulation runs using `jobs` / `onSelectJob`, and remove hardcoded benchmark target percentages and placeholder version text.
- [x] **Replace placeholder `Relationships` tab & fake sync % in `AgentLog`** (`src/components/AgentLog.tsx`): Display real agent relationship edges (partner, trust score, collaboration count, last interaction), show all capability vector dimensions, and display actual task status/confidence.
- [x] **Remove fabricated community guild star counts** (`src/components/ArchetypeSelector.tsx`): Label community presets honestly as curated presets instead of static star numbers.

---

## P2 — High-Value User Enhancements

- [x] **Agent Lifecycle Management in `AgentLog`** (`src/components/AgentLog.tsx`, `src/App.tsx`): Allow switching an agent's mode (`executor` / `critic` / `simulator`) and deleting owned agents with an inline confirmation guard (no `window.confirm`).
- [x] **Swarm Board Job Switcher & Report Export** (`src/components/SwarmBoard.tsx`): Add a job history selector to jump between past simulations, a `+ New Simulation` reset control, an **Auto-Execute** toggle for launch vs. review-before-run, and one-click **Export Markdown Report** for completed or active task outputs.
- [x] **Simulator Filter Support** (`src/App.tsx`): Add `'simulator'` to the Agent Directory mode filter alongside `'all'`, `'executor'`, and `'critic'`.
- [x] **Live `AgentLog` Sync** (`src/App.tsx`): Resolve the active `AgentLog` entity from the live `agents` array so skill point allocations, mode switches, and reputation updates reflect immediately inside the open modal.
- [x] **Onboarding, Manual, FAQ & Settings System** (`src/components/OnboardingStepperModal.tsx`, `AboutInfoPage.tsx`, `SettingsModal.tsx`): 5-step onboarding guide with persistence & reset, 3-tab About / Detailed Manual / FAQ accordion, and responsive mobile fit across `Header`, `SwarmBoard`, and `SwarmVisualizer`.
- [x] **Agent Profile Edit Form** (`src/components/AgentLog.tsx`, `src/hooks/useSwarmManager.ts`): Owned agents now expose an inline **Edit Profile** tab for updating `role`, display name, bio, skills, and behavior rules.
- [x] **Interactive Task Dependency Graph View** (`src/components/TaskDependencyGraph.tsx`, `src/components/SwarmBoard.tsx`): Toggle between **Timeline List** and a tiered SVG **Dependency Graph** with cycle detection and node inspection.
- [x] **Server-Side Job Synthesis Endpoint** (`server.ts`, `src/components/SwarmBoard.tsx`): Added rate-limited `POST /api/swarm/synthesize` using the Gemini Interactions API (`store: false`) with executive deliverable display, copy, and Markdown export integration.
- [x] **Firestore Security Rules Hardening** (`firestore.rules`, `firebase-blueprint.json`): Scoped `workspaces` to owner, scoped `relationships` `allow list` to `resource.data.userId == request.auth.uid`, bounded `institutions` updates and denied client deletes, prevented `ownerId` reassignment on `agents`, added `isValidId` path checks, and allowed Job synthesis fields.
- [x] **Mobile Navigation Drawer & Subpage Header Architecture** (`src/components/AppNav.tsx`, `src/components/PageHeader.tsx`, `src/components/Header.tsx`): Added a collapsible mobile menu toggle, horizontal tab overflow scroll cues, compact subpage masthead, and home-only `SummaryDashboard`.
- [x] **CI Dependency Lockfile Sync** (`package.json`, `package-lock.json`, `.github/workflows/ci.yml`): Removed duplicate `vite` entry, regenerated `package-lock.json` so `npm ci` passes cleanly, and bumped CI runner to Node.js 22.

---

## P3 — Scale, Quality & Operational Hardening

- [x] **Enable TypeScript `strictNullChecks`** (`tsconfig.json`): Enabled `strictNullChecks: true` and resolved nullability issues across components, hooks, and tests (`strict: true` full mode remains a follow-up).
- [ ] **Externalize Rate Limiter Store**: Replace the in-memory `Map` in `server.ts` with Redis or a shared store for multi-replica deployments.
- [ ] **Automated End-to-End Tests**: Add Playwright E2E coverage for Google auth mocking, onboarding stepper, directory filters, scenario launch, and task swarm controls.
- [ ] **OpenTelemetry / Cloud Trace Export**: Forward Pino structured latency telemetry to an external observability backend in production.
- [x] **Accessibility Audit (Baseline)** (`src/App.tsx`, `src/components/AppNav.tsx`, `src/components/SwarmVisualizer.tsx`, modal components): Added `Escape` key closing, `role="dialog"` / `aria-modal="true"` across modals, keyboard focusable D3 graph nodes with ARIA labels, and accessible slider/menu labels (full color-contrast & focus-trap sweep remains optional polish).

---

## Maintenance & Documentation Alignment

- [x] **Synchronize all canonical documentation** (`README.md`, `ARCHITECTURE.md`, `CONTRIBUTING.md`, `SECURITY.md`, `.llm-context/context.md`, `REPOSITORY_STATUS.md`, `.cursorrules`) to accurately reflect implemented code, Firestore rules reality, test directory (`src/test/`), onboarding/manual features, and current test counts.
