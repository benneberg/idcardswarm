# REPOSITORY_STATUS.md

## Summary

* **Status**: Built
* **Working**: Yes
* **Portfolio value**: HIGH
* **Production readiness**: MEDIUM

---

## Findings

| Area | Status | Evidence |
| :--- | :--- | :--- |
| **Visibility** | UNKNOWN | Workspace runs in container without local `.git` directory metadata to verify remote repository privacy state directly. |
| **Implementation** | Built | React 19 frontend (D3 physics graph, radar charts, lineage trees, 5-step onboarding stepper, 3-tab About/Manual/FAQ, Settings modal, Swarm Board job controls) paired with an Express 4.21 backend server and Firestore persistence layer. |
| **Functionality** | Working | P0/P1 audit issues resolved: fixed `WorkspaceInviteModal` role callback, `ArchetypeSelector` duplicate/wiring bug, Firestore-persisted execution lifecycle with Cancel/Retry/Export, task dependency ID remapping, transactional token settlement, live telemetry metrics, and non-blocking toast notifications. |
| **README** | Accurate | Matches live code, onboarding/manual system, API routes, test count, and links to `ROADMAP.md`. |
| **Architecture** | Accurate | `ARCHITECTURE.md` synchronized with actual `firestore.rules` schemas, enums, lifecycle stages, and pending hardening backlog. |
| **Tags** | UNKNOWN | Git history and release tags cannot be queried directly from the workspace container due to absence of local `.git` folder. |
| **Tests / CI** | Strong | **Tests**: 62 automated Vitest tests across 10 test suites (including onboarding/manual/FAQ and lifecycle/metrics/BenchmarkLab coverage). **CI**: `.github/workflows/ci.yml` configured for lint, test, and build. |
| **Security** | Moderate–Solid | `GEMINI_API_KEY` isolated server-side; sliding-window rate limiter (30 req/min); input sanitization; tenant-scoped `jobs`, `tasks`, and `relationships` queries; pending rule tightening for `institutions`, `workspaces`, and `relationships` list tracked in `ROADMAP.md`. |
| **Demo** | Live | Active Cloud Run development and preview deployments. |
| **Installable / Published** | Installable (Not Published) | Private application (`"private": true` in `package.json`). Dockerfile and docker-compose configurations present. |
| **Portfolio** | High Value | Demonstrates full-stack AI orchestration, D3 visualization, transactional Firestore state management, guided onboarding/documentation UX, and automated testing. |

---

## Risks

1. **In-Memory Rate Limiting**: The sliding-window rate limiter in `server.ts` uses an in-memory `Map`, which does not synchronize across multi-replica deployments.
2. **Permissive Rules on Shared Collections**: `institutions`, `workspaces`, and `relationships` `allow list` rules currently permit any authenticated user; owner/member scoping is tracked in `ROADMAP.md`.
3. **TypeScript Strictness**: `tsconfig.json` does not yet enable `strict: true` / `strictNullChecks: true`.
4. **Missing Local Git Metadata**: Container lacks a `.git` folder, making branch/tag history unverifiable internally.

---

## Recommended fixes

See **[ROADMAP.md](./ROADMAP.md)** for the complete prioritized backlog. Highest-value remaining items:
1. Harden `firestore.rules` for `institutions`, `workspaces`, and `relationships` list queries.
2. Enable TypeScript `strict` mode incrementally and eliminate remaining `any` types.
3. Add an optional server-side `/api/swarm/synthesize` endpoint for unified multi-task executive summaries.
4. Externalize rate-limiter state (Redis or shared store) for horizontal scaling.
5. Add Playwright end-to-end tests covering auth flows, onboarding, scenario launch, and task swarm controls.

---

## Final verdict

**Civitas AI is ready to be showcased in a technical portfolio.** The code review fixes eliminated all dead controls, broken Firestore writes, stale token overwrites, blocking `alert()` calls, and hardcoded telemetry placeholders, while adding a responsive onboarding guide, manual, FAQ, and clear engineering roadmap.
