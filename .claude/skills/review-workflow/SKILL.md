---
name: review-workflow
description: Implement the unified inbox, review queues, PR/MR detail, inline comments, and review submission workflows.
---
# Review Workflow

## Product concepts
Keep these concepts distinct:
- Inbox activity: an event that happened.
- Action item: something the current user needs to do.
- Review state: the provider's current review state.
- Local workflow state: read, snoozed, dismissed, assigned-to-self, or locally drafted.
- Review draft: comments and decision not yet submitted.

Do not collapse them into one status field.

## User journeys
Support clear flows for:
- Review requested from the current user.
- User mentioned in a PR/MR discussion.
- New commits after the user's previous review.
- Changes requested on a PR/MR authored by the user.
- PR/MR authored by the user waiting for review.
- Approval, merge, close, or review-request removal.
- Stale or overdue review reminders.

## UI states
Every list/detail flow should account for loading, empty, error, stale data, offline, permission denied, and partial provider availability. Make GitHub/GitLab source and repository context obvious.

## Review editor
- Support file diff navigation and stable file/line context.
- Keep inline comments as drafts until submitted.
- Make pending drafts visible and recoverable.
- Validate that a comment still maps to the current diff before submission.
- Never imply success until the provider confirms the action.
- Clearly distinguish comment-only review, approve, and request-changes actions.

## Tests
Test state transitions, filtering, sorting, snooze/dismiss behavior, new-commit re-review logic, and submission failures.
