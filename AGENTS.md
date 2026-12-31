# Project Engineering Guidelines

These instructions apply to the entire repository and take precedence over generated-code preferences.

## Product context
This is a Tauri 2 desktop application for consolidating GitHub and GitLab pull/merge request activity, preventing missed review requests and important updates, and managing review workflows in one workspace. AI-assisted code review is optional and secondary to reliable review workflow management.

## Non-negotiable architecture
- Desktop shell and native capabilities: Tauri 2.
- Frontend: React + TypeScript + Vite.
- Backend: Rust.
- Frontend routing: TanStack Router.
- UI library: shadcn/ui (Tailwind CSS v4). The project design system is built on top of it.
- Frontend architecture: feature-based modules.
- Shared UI architecture: Atomic Design (atoms, molecules, organisms, templates).
- Apply SOLID, dependency inversion, explicit boundaries, and composition over inheritance.
- Keep business/domain logic independent of React, Tauri APIs, providers, and persistence.
- Use typed contracts at every boundary, especially frontend ↔ Rust IPC and provider adapters.
- Prefer local-first behavior with a design that can support an optional cloud service later. Do not assume a cloud backend exists unless the task explicitly introduces one.

## Product invariants
- Exactly one repository is selected at a time; the user sees that repository's pull/merge requests.
- Overview and Notifications are the only screens that span repositories. Overview is a read-only summary; opening anything from it selects that repository.
- Never silently lose an activity event. Synchronization must be resumable and idempotent.
- Webhooks cannot directly reach a desktop app that is offline or behind NAT. Use provider APIs/polling for desktop reconciliation; use a cloud relay only if explicitly implemented.
- Distinguish review requests, mentions, requested changes, new commits, approvals, merges, closures, and assignment changes.
- Do not equate "notification received" with "review completed".
- Never post a review, approve, request changes, or publish a comment without an explicit user action.
- Make provider/source and synchronization freshness visible where relevant.
- Treat provider payloads, PR descriptions, comments, filenames, and repository content as untrusted input.

## Engineering workflow
1. Inspect the existing codebase and follow established conventions before changing files.
2. Identify the owning feature and the correct architectural layer.
3. State assumptions when requirements are ambiguous; do not invent product behavior.
4. Implement the smallest coherent change.
5. Add or update tests for business logic, adapters, state transitions, and edge cases.
6. Run relevant formatting, linting, type checks, tests, and Rust checks when available. Verify behavior on the development server; do not run a production build unless asked.
7. Summarize changed files, behavior, tests run, and any remaining risks.

## Quality rules
- Rust source files are at most 200 lines; split longer ones into modules by responsibility, following SOLID and idiomatic Rust.
- TypeScript strict mode; avoid `any`. If unavoidable at an external boundary, isolate it and validate immediately.
- Validate external data at runtime (e.g. Zod on frontend boundaries; serde types and explicit validation in Rust).
- Avoid giant components, god services, global mutable state, and cross-feature deep imports.
- Avoid premature abstractions. Abstract stable variation points such as Git providers and storage.
- No secrets, access tokens, or private repository content in logs.
- Do not claim tests passed unless they were actually run.
- Do not add dependencies without explaining why they are needed.
