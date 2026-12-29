---
name: architecture-review
description: Review proposed or existing code for SOLID, feature boundaries, Atomic Design, security, reliability, and maintainability.
---
# Architecture Review

Review the implementation, not just naming or formatting. Report findings by severity and include file/line references when available.

## Inspect
1. Dependency direction: domain/application must not depend on UI, Tauri, provider SDKs, or concrete persistence.
2. Feature ownership: cross-feature access uses public APIs; shared modules contain truly shared code.
3. SOLID: identify real responsibility or coupling problems; do not force interfaces everywhere.
4. Atomic Design: shared primitives are business-agnostic; feature UI stays feature-owned.
5. IPC: typed, validated, minimal, and version-conscious.
6. Sync correctness: idempotency, checkpoints, pagination, retries, rate limits, restart recovery.
7. Security: token handling, least privilege, untrusted input, sensitive logging.
8. UX states: offline, stale, partial provider failure, empty, loading, and permission errors.
9. Tests: meaningful behavior coverage and deterministic dependencies.

## Output format
- Critical: exploitable security issue, data loss, duplicate/incorrect external action, or severe sync correctness failure.
- High: broken user workflow, missed activity risk, incorrect review state, or major architectural boundary violation.
- Medium: maintainability, incomplete edge-case handling, or missing tests with meaningful risk.
- Low: clarity, consistency, or minor design-system issue.

For each finding include:
- Severity
- Location
- What is wrong
- Why it matters
- Concrete remediation

Do not report stylistic preferences as defects. Do not invent issues without evidence. End with a concise overall assessment and test gaps.
