use serde::Deserialize;

use crate::domain::history::{Event, EventKind, EventTarget};

#[derive(Deserialize)]
struct Author {
    username: String,
}

#[derive(Deserialize)]
struct Note {
    noteable_type: String,
    noteable_iid: Option<u64>,
}

#[derive(Deserialize)]
struct PushData {
    #[serde(rename = "ref")]
    reference: Option<String>,
    ref_type: String,
    action: String,
}

#[derive(Deserialize)]
pub(super) struct EventResponse {
    id: u64,
    action_name: String,
    target_type: Option<String>,
    target_iid: Option<u64>,
    created_at: String,
    author: Author,
    push_data: Option<PushData>,
    note: Option<Note>,
}

pub(super) fn event(item: EventResponse) -> Event {
    let number = item.target_iid.unwrap_or_default();
    let target = match (&item.push_data, item.target_type.as_deref(), &item.note) {
        (Some(push), _, _) if push.ref_type == "branch" && push.action != "removed" => {
            push.reference.clone().map(EventTarget::Branch)
        }
        (None, Some("MergeRequest"), _) => item.target_iid.map(EventTarget::PullRequest),
        (None, _, Some(note)) if note.noteable_type == "MergeRequest" => {
            note.noteable_iid.map(EventTarget::PullRequest)
        }
        _ => None,
    };
    let (kind, summary) = match (item.push_data, item.target_type.as_deref()) {
        (Some(push), _) => {
            let name = push.reference.unwrap_or_default();
            let kind = match (push.ref_type.as_str(), push.action.as_str()) {
                ("tag", _) => EventKind::Tag,
                (_, "pushed") => EventKind::Push,
                _ => EventKind::Branch,
            };
            (
                kind,
                format!("{} {} {name}", item.action_name, push.ref_type),
            )
        }
        (None, Some("MergeRequest")) => (
            EventKind::PullRequest,
            format!("{} merge request !{number}", item.action_name),
        ),
        (None, Some("Issue")) => (
            EventKind::Issue,
            format!("{} issue #{number}", item.action_name),
        ),
        (None, Some("Note" | "DiffNote" | "DiscussionNote")) => {
            (EventKind::Comment, "commented".to_owned())
        }
        (None, _) => (EventKind::Other, item.action_name.clone()),
    };
    Event {
        target,
        id: item.id.to_string(),
        actor: item.author.username,
        kind,
        summary,
        created_at: item.created_at,
    }
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::*;

    #[test]
    fn describes_a_push() {
        let raw = json!({"id": 1, "action_name": "pushed to", "created_at": "2026-12-01",
            "author": {"username": "kim"},
            "push_data": {"ref": "main", "ref_type": "branch", "action": "pushed"}});
        let mapped = event(serde_json::from_value(raw).unwrap());
        assert_eq!(mapped.summary, "pushed to branch main");
        assert_eq!(mapped.kind, EventKind::Push);
    }
}
