use std::collections::HashMap;

use serde::Deserialize;
use serde_json::json;

use super::github::GitHub;
use super::github_pulls::{User, avatar, login};
use super::http;
use super::http_write;
use crate::domain::error::ProviderError;
use crate::domain::line_comment::{
    CommentBody, CommentTarget, LineAnchor, LineComment, LineCommentProvider, Side,
};
use crate::domain::pull_request::RepositoryRef;
use crate::domain::review::Thread;

/// Shared by pull request and commit comments.
#[derive(Deserialize)]
struct CommentResponse {
    id: Option<u64>,
    in_reply_to_id: Option<u64>,
    user: Option<User>,
    body: String,
    created_at: String,
    path: Option<String>,
    line: Option<u64>,
    side: Option<String>,
    position: Option<u64>,
}

fn comment(
    item: CommentResponse,
    is_commit: bool,
    threads: &HashMap<u64, Thread>,
) -> Option<LineComment> {
    let thread = item
        .in_reply_to_id
        .or(item.id)
        .and_then(|root| threads.get(&root).cloned());
    let old = item.side.as_deref() == Some("LEFT");
    Some(LineComment {
        avatar_url: avatar(item.user.as_ref()),
        author: login(item.user),
        body: item.body,
        created_at: item.created_at,
        path: item.path?,
        side: if old { Side::Old } else { Side::New },
        // A commit comment's `line` is deprecated; its position is reliable.
        line: item.line.filter(|_| !is_commit),
        position: item.position.filter(|_| is_commit),
        thread,
    })
}

fn route(repository: &RepositoryRef, target: &CommentTarget) -> String {
    let repo = format!("repos/{}", repository.full_name());
    match target {
        CommentTarget::PullRequest { number, .. } => format!("{repo}/pulls/{number}/comments"),
        CommentTarget::Commit(id) => format!("{repo}/commits/{}/comments", id.as_str()),
    }
}

impl LineCommentProvider for GitHub {
    async fn line_comments(
        &self,
        repository: &RepositoryRef,
        target: &CommentTarget,
    ) -> Result<Vec<LineComment>, ProviderError> {
        let url = self.url(&format!("{}?per_page=100", route(repository, target)))?;
        let found: Vec<CommentResponse> =
            http::get_all_pages(self.client(), url, &self.headers()?).await?;
        let is_commit = matches!(target, CommentTarget::Commit(_));
        let threads = match target {
            CommentTarget::PullRequest { number, .. } if !found.is_empty() => {
                self.threads(repository, *number).await?
            }
            _ => HashMap::new(),
        };
        Ok(found
            .into_iter()
            .filter_map(|item| comment(item, is_commit, &threads))
            .collect())
    }

    async fn add_line_comment(
        &self,
        repository: &RepositoryRef,
        target: &CommentTarget,
        anchor: &LineAnchor,
        body: &CommentBody,
    ) -> Result<(), ProviderError> {
        let payload = match target {
            CommentTarget::PullRequest { refs, .. } => {
                let refs = refs.as_ref().ok_or(ProviderError::Rejected)?;
                let (side, line) = anchor.line()?;
                json!({
                    "body": body.as_str(),
                    "commit_id": refs.head,
                    "path": anchor.path,
                    "line": line,
                    "side": if side == Side::Old { "LEFT" } else { "RIGHT" },
                })
            }
            CommentTarget::Commit(_) => json!({
                "body": body.as_str(),
                "path": anchor.path,
                "position": anchor.position,
            }),
        };
        let url = self.url(&route(repository, target))?;
        http_write::post(self.client(), url, &self.headers()?, &payload).await
    }
}

#[cfg(test)]
#[path = "github_comments_tests.rs"]
mod tests;
