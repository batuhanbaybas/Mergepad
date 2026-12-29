use serde::Deserialize;

use super::github::GitHub;
use super::github_pulls::{PullResponse, User, avatar, login};
use super::http;
use crate::domain::error::ProviderError;
use crate::domain::pull_request::RepositoryRef;
use crate::domain::pull_request_detail::{
    ChangedFile, Comment, FileStatus, PullRequestDetail, PullRequestDetailProvider, PullState,
    Verdict,
};

#[derive(Deserialize)]
struct DetailResponse {
    #[serde(flatten)]
    summary: PullResponse,
    body: Option<String>,
    state: Option<String>,
    #[serde(default)]
    merged: bool,
}

#[derive(Deserialize)]
pub(super) struct FileResponse {
    filename: String,
    previous_filename: Option<String>,
    status: String,
    additions: u64,
    deletions: u64,
    patch: Option<String>,
}

/// Covers conversation comments, diff comments and reviews.
#[derive(Deserialize)]
struct CommentResponse {
    user: Option<User>,
    body: Option<String>,
    created_at: Option<String>,
    submitted_at: Option<String>,
    path: Option<String>,
    line: Option<u64>,
    state: Option<String>,
}

pub(super) fn file(item: FileResponse) -> ChangedFile {
    ChangedFile {
        status: match item.status.as_str() {
            "added" => FileStatus::Added,
            "removed" => FileStatus::Removed,
            "renamed" => FileStatus::Renamed,
            _ => FileStatus::Modified,
        },
        path: item.filename,
        previous_path: item.previous_filename,
        additions: item.additions,
        deletions: item.deletions,
        patch: item.patch,
    }
}

/// Skips unsubmitted reviews and empty ones that carry no verdict.
fn comment(item: CommentResponse) -> Option<Comment> {
    let verdict = match item.state.as_deref() {
        Some("APPROVED") => Some(Verdict::Approved),
        Some("CHANGES_REQUESTED") => Some(Verdict::ChangesRequested),
        Some("PENDING") => return None,
        _ => None,
    };
    let body = item.body.unwrap_or_default();
    (verdict.is_some() || !body.is_empty()).then(|| Comment {
        avatar_url: avatar(item.user.as_ref()),
        author: login(item.user),
        body,
        created_at: item.created_at.or(item.submitted_at).unwrap_or_default(),
        path: item.path,
        line: item.line,
        verdict,
    })
}

impl PullRequestDetailProvider for GitHub {
    async fn detail(
        &self,
        repository: &RepositoryRef,
        number: u64,
    ) -> Result<PullRequestDetail, ProviderError> {
        let repo = format!("repos/{}", repository.full_name());
        let headers = self.headers()?;
        let client = self.client();
        let found: DetailResponse = http::get_one(
            client,
            self.url(&format!("{repo}/pulls/{number}"))?,
            &headers,
        )
        .await?;
        let files: Vec<FileResponse> = http::get_all_pages(
            client,
            self.url(&format!("{repo}/pulls/{number}/files?per_page=100"))?,
            &headers,
        )
        .await?;
        let mut comments = Vec::new();
        for path in [
            format!("{repo}/issues/{number}/comments?per_page=100"),
            format!("{repo}/pulls/{number}/comments?per_page=100"),
            format!("{repo}/pulls/{number}/reviews?per_page=100"),
        ] {
            let page: Vec<CommentResponse> =
                http::get_all_pages(client, self.url(&path)?, &headers).await?;
            comments.extend(page.into_iter().filter_map(comment));
        }
        comments.sort_by(|a, b| a.created_at.cmp(&b.created_at));
        let state = match found.state.as_deref() {
            _ if found.merged => PullState::Merged,
            Some("closed") => PullState::Closed,
            _ => PullState::Open,
        };
        Ok(PullRequestDetail {
            state,
            diff_refs: found.summary.diff_refs(),
            summary: found.summary.into(),
            description: found.body.unwrap_or_default(),
            files: files.into_iter().map(file).collect(),
            comments,
        })
    }
}

#[cfg(test)]
#[path = "github_detail_tests.rs"]
mod tests;
