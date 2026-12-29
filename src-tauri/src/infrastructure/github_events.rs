use serde::Deserialize;

use crate::domain::history::{Event, EventKind, EventTarget};

#[derive(Deserialize)]
struct Actor {
    login: String,
}

#[derive(Deserialize)]
struct Numbered {
    number: u64,
    /// Present on an issue that is really a pull request.
    pull_request: Option<serde::de::IgnoredAny>,
}

#[derive(Deserialize)]
struct Release {
    tag_name: String,
}

#[derive(Deserialize)]
struct Payload {
    action: Option<String>,
    #[serde(rename = "ref")]
    reference: Option<String>,
    ref_type: Option<String>,
    number: Option<u64>,
    pull_request: Option<Numbered>,
    issue: Option<Numbered>,
    release: Option<Release>,
}

#[derive(Deserialize)]
pub(super) struct EventResponse {
    id: String,
    #[serde(rename = "type")]
    kind: String,
    actor: Actor,
    payload: Payload,
    created_at: String,
}

pub(super) fn event(item: EventResponse) -> Event {
    let payload = item.payload;
    let action = payload.action.unwrap_or_default();
    let reference = payload.reference.unwrap_or_default();
    let reference = reference.trim_start_matches("refs/heads/");
    let ref_type = payload.ref_type.unwrap_or_default();
    let pull_number = payload
        .number
        .or(payload.pull_request.map(|p| p.number))
        .or(payload
            .issue
            .as_ref()
            .filter(|i| i.pull_request.is_some())
            .map(|i| i.number));
    let number = pull_number
        .or(payload.issue.map(|i| i.number))
        .unwrap_or_default();
    let ref_kind = if ref_type == "tag" {
        EventKind::Tag
    } else {
        EventKind::Branch
    };
    let (kind, summary) = match item.kind.as_str() {
        "PushEvent" => (EventKind::Push, format!("pushed to {reference}")),
        "CreateEvent" => (ref_kind, format!("created {ref_type} {reference}")),
        "DeleteEvent" => (ref_kind, format!("deleted {ref_type} {reference}")),
        "PullRequestEvent" => (
            EventKind::PullRequest,
            format!("{action} pull request #{number}"),
        ),
        "PullRequestReviewEvent" => (EventKind::Review, format!("reviewed #{number}")),
        "PullRequestReviewCommentEvent" | "IssueCommentEvent" => {
            (EventKind::Comment, format!("commented on #{number}"))
        }
        "IssuesEvent" => (EventKind::Issue, format!("{action} issue #{number}")),
        "ReleaseEvent" => {
            let tag = payload.release.map(|r| r.tag_name).unwrap_or_default();
            (EventKind::Release, format!("{action} release {tag}"))
        }
        other => (EventKind::Other, other.trim_end_matches("Event").to_owned()),
    };
    let target = match kind {
        EventKind::Push | EventKind::Branch
            if item.kind != "DeleteEvent" && !reference.starts_with("refs/") =>
        {
            Some(EventTarget::Branch(reference.to_owned()))
        }
        EventKind::PullRequest | EventKind::Review | EventKind::Comment => {
            pull_number.map(EventTarget::PullRequest)
        }
        _ => None,
    };
    Event {
        target,
        id: item.id,
        actor: item.actor.login,
        kind,
        summary,
        created_at: item.created_at,
    }
}

#[cfg(test)]
mod tests {
    use serde_json::{Value, json};

    use super::*;

    fn map(kind: &str, payload: Value) -> Event {
        let raw = json!({"id": "1", "type": kind, "actor": {"login": "kim"},
            "created_at": "2026-12-01", "payload": payload});
        event(serde_json::from_value(raw).unwrap())
    }

    #[test]
    fn describes_pushes_and_tags() {
        let push = map("PushEvent", json!({"ref": "refs/heads/main"}));
        assert_eq!(push.summary, "pushed to main");
        assert_eq!(push.target, Some(EventTarget::Branch("main".to_owned())));
        let tag = map("CreateEvent", json!({"ref": "v1", "ref_type": "tag"}));
        assert_eq!(tag.kind, EventKind::Tag);
    }

    #[test]
    fn keeps_unknown_events_visible() {
        assert_eq!(map("ForkEvent", json!({})).summary, "Fork");
    }
}
