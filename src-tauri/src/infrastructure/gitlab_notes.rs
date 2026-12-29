//! GitLab reports most activity as notes, automatic ones included.
use serde::Deserialize;

use super::gitlab_activity::{Context, User};
use crate::domain::activity::{Activity, ActivityKind, mentions};

#[derive(Deserialize)]
pub(super) struct Note {
    id: u64,
    author: User,
    body: String,
    created_at: String,
    system: bool,
}

fn kind(note: &Note, me: &str) -> Option<ActivityKind> {
    let named = mentions(&note.body, me);
    if !note.system {
        return Some(if named {
            ActivityKind::Mentioned
        } else {
            ActivityKind::Commented
        });
    }
    let body = note.body.as_str();
    if body.starts_with("requested review from") {
        named.then_some(ActivityKind::ReviewRequested)
    } else if body.starts_with("assigned to") {
        named.then_some(ActivityKind::Assigned)
    } else if body.starts_with("approved this merge request") {
        Some(ActivityKind::Approved)
    } else if body.starts_with("requested changes") {
        Some(ActivityKind::ChangesRequested)
    } else {
        None
    }
}

pub(super) fn translate(context: &Context, notes: Vec<Note>) -> Vec<Activity> {
    notes
        .into_iter()
        .filter_map(|note| {
            let kind = kind(&note, context.me)?;
            let id = format!("note:{}", note.id);
            context.activity(id, kind, &note.author.username, &note.created_at)
        })
        .collect()
}
