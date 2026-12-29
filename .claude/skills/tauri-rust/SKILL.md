---
name: tauri-rust
description: Implement native desktop capabilities and Rust application services in the Tauri 2 backend.
---
# Tauri and Rust

## Layering
- `commands`: thin IPC handlers only.
- `application`: use-cases and orchestration.
- `domain`: entities, value objects, invariants, and ports.
- `infrastructure`: SQLite, provider HTTP clients, secure credential storage, OS notifications.
- `events`: typed event payloads emitted to the frontend.
- `sync`: scheduling, checkpoints, reconciliation, and retry policies.

Adapt names to the repository's established structure, but preserve the boundaries.

## IPC
- Use explicit request/response DTOs.
- Validate inputs and return structured errors.
- Avoid exposing internal domain/database structs directly as long-lived IPC contracts.
- Keep command surface minimal and capabilities least-privilege.
- Do not pass secrets to the frontend.
- Document event names and payload schemas.

## Native security
- Use OS-backed credential storage where practical.
- Never store secrets in plain SQLite, frontend storage, logs, or crash reports.
- Restrict filesystem and shell capabilities.
- Validate all paths and prevent path traversal.
- Treat imported files and provider responses as untrusted.

## Reliability
- Use migrations and transactions.
- Ensure background tasks stop cleanly.
- Bound concurrency, set timeouts, and handle cancellation.
- Test use-cases without launching the Tauri runtime where possible.
