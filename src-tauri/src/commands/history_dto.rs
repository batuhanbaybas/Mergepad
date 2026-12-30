use serde::Serialize;

use super::pull_request_detail::FileDto;
use crate::domain::branch::Branch;
use crate::domain::history::{Commit, CommitDetail, Event, EventKind, EventTarget};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CommitDto {
    sha: String,
    title: String,
    author: String,
    avatar_url: Option<String>,
    committed_at: String,
    url: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BranchDto {
    name: String,
    is_protected: bool,
    is_default: bool,
    sha: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EventDto {
    id: String,
    actor: String,
    kind: &'static str,
    summary: String,
    created_at: String,
    branch: Option<String>,
    pull_request: Option<u64>,
}

#[derive(Serialize)]
pub struct CommitDetailDto {
    message: String,
    author: String,
    #[serde(rename = "avatarUrl")]
    avatar_url: Option<String>,
    #[serde(rename = "committedAt")]
    committed_at: String,
    files: Vec<FileDto>,
}

impl From<CommitDetail> for CommitDetailDto {
    fn from(value: CommitDetail) -> Self {
        Self {
            message: value.message,
            author: value.author,
            avatar_url: value.avatar_url,
            committed_at: value.committed_at,
            files: value.files.into_iter().map(FileDto::from).collect(),
        }
    }
}

impl From<Commit> for CommitDto {
    fn from(value: Commit) -> Self {
        Self {
            sha: value.sha,
            title: value.title,
            author: value.author,
            avatar_url: value.avatar_url,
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
            is_default: value.is_default,
            sha: value.sha,
        }
    }
}

impl From<Event> for EventDto {
    fn from(value: Event) -> Self {
        let (branch, pull_request) = match value.target {
            Some(EventTarget::Branch(name)) => (Some(name), None),
            Some(EventTarget::PullRequest(number)) => (None, Some(number)),
            None => (None, None),
        };
        Self {
            branch,
            pull_request,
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
