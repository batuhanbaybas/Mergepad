use serde::Deserialize;
use serde_json::json;

use super::gitlab::GitLab;
use super::gitlab_pulls::User;
use super::http;
use crate::domain::error::ProviderError;
use crate::domain::line_comment::{
    CommentBody, CommentTarget, LineAnchor, LineComment, LineCommentProvider, Side,
};
use crate::domain::pull_request::RepositoryRef;

#[derive(Deserialize)]
struct Position {
    new_path: Option<String>,
    new_line: Option<u64>,
    old_line: Option<u64>,
}

#[derive(Deserialize)]
struct NoteResponse {
    author: User,
    body: String,
    created_at: String,
    position: Option<Position>,
}

#[derive(Deserialize)]
struct CommitNoteResponse {
    author: User,
    note: String,
    created_at: Option<String>,
    path: Option<String>,
    line: Option<u64>,
    line_type: Option<String>,
}

fn note(item: NoteResponse) -> Option<LineComment> {
    let position = item.position?;
    Some(LineComment {
        author: item.author.username,
        body: item.body,
        created_at: item.created_at,
        path: position.new_path?,
        side: match position.new_line {
            Some(_) => Side::New,
            None => Side::Old,
        },
        line: position.new_line.or(position.old_line),
        position: None,
    })
}

fn commit_note(item: CommitNoteResponse) -> Option<LineComment> {
    let old = item.line_type.as_deref() == Some("old");
    Some(LineComment {
        author: item.author.username,
        body: item.note,
        created_at: item.created_at.unwrap_or_default(),
        path: item.path?,
        side: if old { Side::Old } else { Side::New },
        line: item.line,
        position: None,
    })
}

impl GitLab {
    fn project(&self, repository: &RepositoryRef) -> String {
        format!("api/v4/projects/{}", repository.id())
    }
}

impl LineCommentProvider for GitLab {
    async fn line_comments(
        &self,
        repository: &RepositoryRef,
        target: &CommentTarget,
    ) -> Result<Vec<LineComment>, ProviderError> {
        let project = self.project(repository);
        let headers = self.headers()?;
        match target {
            CommentTarget::PullRequest { number, .. } => {
                let path = format!("{project}/merge_requests/{number}/notes?sort=asc&per_page=100");
                let found: Vec<NoteResponse> =
                    http::get_all_pages(self.client(), self.url(&path)?, &headers).await?;
                Ok(found.into_iter().filter_map(note).collect())
            }
            CommentTarget::Commit(id) => {
                let path = format!(
                    "{project}/repository/commits/{}/comments?per_page=100",
                    id.as_str()
                );
                let found: Vec<CommitNoteResponse> =
                    http::get_all_pages(self.client(), self.url(&path)?, &headers).await?;
                Ok(found.into_iter().filter_map(commit_note).collect())
            }
        }
    }

    async fn add_line_comment(
        &self,
        repository: &RepositoryRef,
        target: &CommentTarget,
        anchor: &LineAnchor,
        body: &CommentBody,
    ) -> Result<(), ProviderError> {
        let project = self.project(repository);
        let (path, payload) = match target {
            CommentTarget::PullRequest { number, refs } => {
                let refs = refs.as_ref().ok_or(ProviderError::Rejected)?;
                (
                    format!("{project}/merge_requests/{number}/discussions"),
                    json!({
                        "body": body.as_str(),
                        "position": {
                            "position_type": "text",
                            "base_sha": refs.base,
                            "start_sha": refs.start,
                            "head_sha": refs.head,
                            "old_path": anchor.old_path,
                            "new_path": anchor.path,
                            "old_line": anchor.old_line,
                            "new_line": anchor.new_line,
                        },
                    }),
                )
            }
            CommentTarget::Commit(id) => {
                let (side, line) = anchor.line()?;
                (
                    format!("{project}/repository/commits/{}/comments", id.as_str()),
                    json!({
                        "note": body.as_str(),
                        "path": anchor.path,
                        "line": line,
                        "line_type": if side == Side::Old { "old" } else { "new" },
                    }),
                )
            }
        };
        http::post(self.client(), self.url(&path)?, &self.headers()?, &payload).await
    }
}
