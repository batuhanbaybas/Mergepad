//! IPC: `list_pull_requests { provider, repositoryId, fullName, page }`.
use serde::Serialize;
use tauri::State;

use super::auth::AuthState;
use super::error::CommandError;
use super::page_dto::PageDto;
use super::provider::ProviderDto;
use super::session::provider_config;
use crate::domain::page::PageNumber;
use crate::domain::pull_request::{PullRequest, PullRequestProvider, RepositoryRef};
use crate::domain::repository::ProviderKind;
use crate::infrastructure::{github::GitHub, gitlab::GitLab};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PullRequestDto {
    number: u64,
    title: String,
    url: String,
    author: String,
    is_draft: bool,
    updated_at: String,
    source_branch: String,
    target_branch: String,
    reviewers: Vec<String>,
}

impl From<PullRequest> for PullRequestDto {
    fn from(value: PullRequest) -> Self {
        Self {
            number: value.number,
            title: value.title,
            url: value.url,
            author: value.author,
            is_draft: value.is_draft,
            updated_at: value.updated_at,
            source_branch: value.source_branch,
            target_branch: value.target_branch,
            reviewers: value.reviewers,
        }
    }
}

#[tauri::command]
pub async fn list_pull_requests(
    provider: ProviderDto,
    repository_id: String,
    full_name: String,
    page: u32,
    state: State<'_, AuthState>,
) -> Result<PageDto<PullRequestDto>, CommandError> {
    let repository = RepositoryRef::new(&repository_id, &full_name)?;
    let page = PageNumber::new(page)?;
    let kind = ProviderKind::from(provider);
    let config = provider_config(kind, &state).await?;
    let found = match kind {
        ProviderKind::GitHub => GitHub::new(config)?.list_open(&repository, page).await?,
        ProviderKind::GitLab | ProviderKind::GitLabServer => {
            GitLab::new(config)?.list_open(&repository, page).await?
        }
    };
    Ok(PageDto::from_page(found))
}
