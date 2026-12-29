---
name: feature-development
description: Plan and implement a feature in the Tauri + React review-workflow application while preserving feature boundaries, SOLID, and testability.
---
# Feature Development

Use this skill when implementing a new product capability or modifying an existing feature.

## Workflow
1. Inspect the repository structure, package scripts, Rust modules, and existing conventions.
2. Identify the owning feature and its public API. Do not create a new abstraction until you understand existing ones.
3. Write a short implementation plan: user behavior, domain changes, UI changes, persistence/IPC changes, tests, and risks.
4. Define or update domain types and use-cases before wiring UI.
5. Keep React components focused on presentation and interaction. Put orchestration in feature hooks/services or application use-cases.
6. Add typed IPC only when native/backend work is required. Keep Tauri commands thin.
7. Add tests for success, empty, error, permission, and retry states as relevant.
8. Run the narrowest relevant checks, then broader checks if practical.
9. Summarize behavior, changed files, tests, and unresolved decisions.

## Architecture checklist
- Is the feature in `src/features/<name>`?
- Are cross-feature imports using public exports only?
- Is shared UI genuinely reusable and business-agnostic?
- Are dependencies injected at boundaries?
- Is external data validated?
- Are loading, empty, stale, offline, and error states represented?
- Are side effects explicit and cancellable?
- Is user data preserved across sync and restart?

## Avoid
- Components that call provider APIs directly.
- Tauri command calls scattered through UI components.
- A single global store containing all application state.
- `any` or unchecked casts.
- Hidden side effects during render.
- Silent failure or optimistic success for external review actions.
