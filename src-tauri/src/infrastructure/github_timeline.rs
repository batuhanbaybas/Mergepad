//! What a GitHub pull request timeline means to the signed-in user.
use serde::Deserialize;

use super::github_activity::{Context, Login};
use crate::domain::activity::{Activity, ActivityKind, mentions};

#[derive(Deserialize)]
pub(super) struct TimelineItem {
    id: Option<u64>,
    event: Option<String>,
    actor: Option<Login>,
    user: Option<Login>,
    requested_reviewer: Option<Login>,
    assignee: Option<Login>,
    state: Option<String>,
    body: Option<String>,
    created_at: Option<String>,
    submitted_at: Option<String>,
}

pub(super) fn mention(
    context: &Context,
    id: String,
    actor: &str,
    at: &str,
    text: &str,
) -> Option<Activity> {
    if !mentions(text, context.me) {
        return None;
    }
    context.activity(id, ActivityKind::Mentioned, actor, at)
}

pub(super) fn translate(context: &Context, items: Vec<TimelineItem>) -> Vec<Activity> {
    let merged = items.iter().any(|i| i.event.as_deref() == Some("merged"));
    let is_me = |who: &Option<Login>| {
        who.as_ref()
            .is_some_and(|w| w.login.eq_ignore_ascii_case(context.me))
    };
    let mut found = Vec::new();
    for item in items {
        let Some(id) = item.id else { continue };
        let kind = match item.event.as_deref().unwrap_or_default() {
            "review_requested" if is_me(&item.requested_reviewer) => ActivityKind::ReviewRequested,
            "assigned" if is_me(&item.assignee) => ActivityKind::Assigned,
            "reviewed" => match item.state.as_deref() {
                Some("approved") => ActivityKind::Approved,
                Some("changes_requested") => ActivityKind::ChangesRequested,
                Some("commented") => ActivityKind::Commented,
                _ => continue,
            },
            "commented" => ActivityKind::Commented,
            "merged" => ActivityKind::Merged,
            // Merging also closes; that is one piece of news.
            "closed" if !merged => ActivityKind::Closed,
            _ => continue,
        };
        let person = item.user.as_ref().or(item.actor.as_ref());
        let actor = person.map_or("", |p| &p.login);
        let at = item.created_at.or(item.submitted_at).unwrap_or_default();
        let text = item.body.unwrap_or_default();
        // Reviews, comments and events each number their own.
        let id = format!("{}:{id}", item.event.as_deref().unwrap_or_default());
        match mention(context, id.clone(), actor, &at, &text) {
            // A comment that names the user is told as a mention.
            Some(named) if kind == ActivityKind::Commented => found.push(named),
            named => {
                found.extend(named.map(|n| Activity {
                    id: format!("mention:{id}"),
                    ..n
                }));
                found.extend(context.activity(id, kind, actor, &at));
            }
        }
    }
    found
}
