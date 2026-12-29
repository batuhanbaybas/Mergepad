---
name: reliable-sync
description: Design, implement, or debug reliable synchronization and missed-activity recovery for the desktop application.
---
# Reliable Synchronization

The product promise is that users should not miss actionable review activity. Treat synchronization as a reliability-critical subsystem.

## Core model
- Separate ingestion, normalization, persistence, inbox projection, and notification delivery.
- Persist checkpoints per provider account and repository where appropriate.
- Persist raw/minimal source identifiers needed for traceability without unnecessarily retaining private payloads.
- Use stable event IDs when available; otherwise use a documented deterministic deduplication key.
- Track provider event time, ingestion time, and processing state separately.

## Desktop constraints
- A desktop app cannot receive inbound webhooks while offline or unreachable.
- Use polling/reconciliation against provider APIs for desktop-only operation.
- A cloud webhook relay is a separate optional service and must not be assumed.
- On app startup/resume, reconcile from the last successful checkpoint.
- Use overlapping time windows for timestamp-based polling and deduplicate results.

## Failure handling
- Process paginated results completely.
- Persist each page or batch transactionally and advance the checkpoint only after successful persistence.
- Retry transient network/server failures with exponential backoff and jitter.
- Respect provider rate limits.
- Make jobs cancellable and safe during shutdown.
- A duplicate event must not duplicate inbox entries, reminders, or notifications.
- A failed notification delivery must not cause the source event to be re-ingested.

## User experience
Expose sync state, last successful sync, and recoverable errors. Never mark an event as read or a review as completed simply because synchronization succeeded.

## Tests
Cover duplicate and out-of-order events, overlapping windows, pagination, restart recovery, offline startup, partial failure, rate limiting, and expired credentials.
