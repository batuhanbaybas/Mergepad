use serde::Serialize;

use crate::domain::history::{Branch, Commit, Event, EventKind};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CommitDto {
    sha: String,
    title: String,
    author: String,
    committed_at: String,
    url: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BranchDto {
    name: String,
    is_protected: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EventDto {
    id: String,
    actor: String,
    kind: &'static str,
    summary: String,
    created_at: String,
}

impl From<Commit> for CommitDto {
    fn from(value: Commit) -> Self {
        Self {
            sha: value.sha,
            title: value.title,
            author: value.author,
            committed_at: value.committed_at,
            url: value.url,
        }
    }
}

impl From<Branch> for BranchDto {
    fn from(value: Branch) -> Self {
        Self {
            name: value.name,
            is_protected: value.is_protected,
        }
    }
}

impl From<Event> for EventDto {
    fn from(value: Event) -> Self {
        Self {
            id: value.id,
            actor: value.actor,
            kind: match value.kind {
                EventKind::Push => "push",
                EventKind::Branch => "branch",
                EventKind::Tag => "tag",
                EventKind::PullRequest => "pullRequest",
                EventKind::Review => "review",
                EventKind::Comment => "comment",
                EventKind::Issue => "issue",
                EventKind::Release => "release",
                EventKind::Other => "other",
            },
            summary: value.summary,
            created_at: value.created_at,
        }
    }
}
