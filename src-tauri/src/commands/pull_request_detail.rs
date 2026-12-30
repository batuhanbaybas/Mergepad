//! IPC: `get_pull_request { provider, repositoryId, fullName, number }`.
use serde::Serialize;
use tauri::State;

use super::auth::AuthState;
use super::comments_dto::RefsDto;
use super::error::CommandError;
use super::provider::ProviderDto;
use super::pull_requests::PullRequestDto;
use super::session::provider_config;
use crate::domain::pull_request::RepositoryRef;
use crate::domain::pull_request_detail::{
    ChangedFile, Comment, FileStatus, PullRequestDetailProvider, PullState, Verdict,
};
use crate::domain::repository::ProviderKind;
use crate::infrastructure::{github::GitHub, gitlab::GitLab};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FileDto {
    path: String,
    previous_path: Option<String>,
    status: &'static str,
    additions: u64,
    deletions: u64,
    patch: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CommentDto {
    author: String,
    avatar_url: Option<String>,
    body: String,
    created_at: String,
    path: Option<String>,
    line: Option<u64>,
    verdict: Option<&'static str>,
}

#[derive(Serialize)]
pub struct DetailDto {
    summary: PullRequestDto,
    state: &'static str,
    description: String,
    files: Vec<FileDto>,
    comments: Vec<CommentDto>,
    #[serde(rename = "diffRefs")]
    diff_refs: Option<RefsDto>,
}

impl From<ChangedFile> for FileDto {
    fn from(file: ChangedFile) -> Self {
        Self {
            path: file.path,
            previous_path: file.previous_path,
            status: match file.status {
                FileStatus::Added => "added",
                FileStatus::Removed => "removed",
                FileStatus::Renamed => "renamed",
                FileStatus::Modified => "modified",
            },
            additions: file.additions,
            deletions: file.deletions,
            patch: file.patch,
        }
    }
}

impl From<Comment> for CommentDto {
    fn from(comment: Comment) -> Self {
        Self {
            author: comment.author,
            avatar_url: comment.avatar_url,
            body: comment.body,
            created_at: comment.created_at,
            path: comment.path,
            line: comment.line,
            verdict: comment.verdict.map(|verdict| match verdict {
                Verdict::Approved => "approved",
                Verdict::ChangesRequested => "changesRequested",
            }),
        }
    }
}

#[tauri::command]
pub async fn get_pull_request(
    provider: ProviderDto,
    repository_id: String,
    full_name: String,
    number: u64,
    state: State<'_, AuthState>,
) -> Result<DetailDto, CommandError> {
    let repository = RepositoryRef::new(&repository_id, &full_name)?;
    let kind = ProviderKind::from(provider);
    let config = provider_config(kind, &state).await?;
    let found = match kind {
        ProviderKind::GitHub => GitHub::new(config)?.detail(&repository, number).await?,
        ProviderKind::GitLab | ProviderKind::GitLabServer => {
            GitLab::new(config)?.detail(&repository, number).await?
        }
    };
    Ok(DetailDto {
        summary: found.summary.into(),
        state: match found.state {
            PullState::Open => "open",
            PullState::Merged => "merged",
            PullState::Closed => "closed",
        },
        diff_refs: found.diff_refs.map(RefsDto::from),
        description: found.description,
        files: found.files.into_iter().map(FileDto::from).collect(),
        comments: found.comments.into_iter().map(CommentDto::from).collect(),
    })
}
