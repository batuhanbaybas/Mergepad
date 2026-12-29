use serde::{Deserialize, Serialize};

use crate::domain::error::ProviderError;
use crate::domain::history::CommitId;
use crate::domain::line_comment::{CommentTarget, DiffRefs, LineAnchor, LineComment, Side};

#[derive(Serialize, Deserialize)]
pub struct RefsDto {
    base: String,
    start: String,
    head: String,
}

impl From<DiffRefs> for RefsDto {
    fn from(refs: DiffRefs) -> Self {
        Self {
            base: refs.base,
            start: refs.start,
            head: refs.head,
        }
    }
}

#[derive(Deserialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum TargetDto {
    PullRequest { number: u64, refs: Option<RefsDto> },
    Commit { sha: String },
}

impl TryFrom<TargetDto> for CommentTarget {
    type Error = ProviderError;

    fn try_from(value: TargetDto) -> Result<Self, ProviderError> {
        Ok(match value {
            TargetDto::PullRequest { number, refs } => Self::PullRequest {
                number,
                refs: refs.map(|r| DiffRefs {
                    base: r.base,
                    start: r.start,
                    head: r.head,
                }),
            },
            TargetDto::Commit { sha } => Self::Commit(CommitId::new(&sha)?),
        })
    }
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AnchorDto {
    path: String,
    old_path: String,
    old_line: Option<u64>,
    new_line: Option<u64>,
    position: u64,
}

impl From<AnchorDto> for LineAnchor {
    fn from(anchor: AnchorDto) -> Self {
        Self {
            path: anchor.path,
            old_path: anchor.old_path,
            old_line: anchor.old_line,
            new_line: anchor.new_line,
            position: anchor.position,
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LineCommentDto {
    author: String,
    avatar_url: Option<String>,
    body: String,
    created_at: String,
    path: String,
    side: &'static str,
    line: Option<u64>,
    position: Option<u64>,
    thread: Option<ThreadDto>,
}

#[derive(Serialize)]
pub struct ThreadDto {
    id: String,
    root: String,
    resolved: Option<bool>,
}

impl From<LineComment> for LineCommentDto {
    fn from(comment: LineComment) -> Self {
        Self {
            author: comment.author,
            avatar_url: comment.avatar_url,
            body: comment.body,
            created_at: comment.created_at,
            path: comment.path,
            side: match comment.side {
                Side::Old => "old",
                Side::New => "new",
            },
            line: comment.line,
            position: comment.position,
            thread: comment.thread.map(|t| ThreadDto {
                id: t.id,
                root: t.root,
                resolved: t.resolved,
            }),
        }
    }
}
