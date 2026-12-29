---
name: git-provider-integration
description: Add or modify GitHub/GitLab integrations using provider-neutral ports, typed adapters, safe credentials, and reliable API behavior.
---
# Git Provider Integration

## Design
- Keep provider-neutral contracts in the domain/application layer.
- Implement provider-specific behavior in separate adapters.
- Do not leak provider SDK response types outside adapters.
- Represent provider capabilities explicitly when APIs differ (draft support, review states, discussions, approvals, merge rules).
- Preserve host/base URL for GitLab instances and any supported enterprise GitHub hosts.

## API behavior
- Handle pagination until completion.
- Respect rate limits and Retry-After.
- Use bounded retries for transient failures; do not retry validation, permission, or authentication failures blindly.
- Handle expired/revoked tokens and ask the user to reconnect.
- Request minimum required scopes and explain why each permission is needed.
- Never log authorization headers, tokens, raw secrets, or private source content.

## Normalization
Normalize repositories, pull/merge requests, users, review requests, review decisions, comments, and activity events. Preserve original provider IDs and URLs. Do not infer missing data.

## Review actions
- Require an explicit user-triggered action before posting comments, submitting a review, approving, or requesting changes.
- Show a confirmation or clear action state for irreversible/high-impact actions.
- Handle stale diff positions and provider validation errors without claiming the comment was posted.
- Keep draft comments local until the user explicitly submits them.

## Tests
Use mocked HTTP responses and fixtures for pagination, rate limits, missing fields, permission errors, token expiry, and provider-specific differences.
