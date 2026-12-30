//! IPC: `list_commits` (optional `branch`), `get_commit` (`sha`),
//! `list_branches`, `list_events`, `get_branch`; lists take a `page`; all take `{ provider, repositoryId, fullName }`.
use tauri::State;

use super::auth::AuthState;
use super::error::CommandError;
use super::history_dto::{BranchDto, CommitDetailDto, CommitDto, EventDto};
use super::page_dto::PageDto;
use super::provider::ProviderDto;
use super::session::provider_config;
use crate::domain::branch::{BranchName, BranchProvider};
use crate::domain::error::ProviderError;
use crate::domain::history::{CommitId, HistoryProvider};
use crate::domain::page::PageNumber;
use crate::domain::pull_request::RepositoryRef;
use crate::domain::repository::ProviderKind;
use crate::infrastructure::config::ProviderConfig;
use crate::infrastructure::{github::GitHub, gitlab::GitLab};

async fn session(
    provider: ProviderDto,
    state: &AuthState,
) -> Result<(ProviderKind, ProviderConfig), CommandError> {
    let kind = ProviderKind::from(provider);
    Ok((kind, provider_config(kind, state).await?))
}

/// Runs one `HistoryProvider` method on the signed-in provider.
macro_rules! on_provider {
    ($session:expr, |$api:ident| $call:expr) => {{
        let (kind, config) = $session;
        match kind {
            ProviderKind::GitHub => {
                let $api = GitHub::new(config)?;
                $call.await?
            }
            ProviderKind::GitLab | ProviderKind::GitLabServer => {
                let $api = GitLab::new(config)?;
                $call.await?
            }
        }
    }};
}

#[tauri::command]
pub async fn list_commits(
    provider: ProviderDto,
    repository_id: String,
    full_name: String,
    branch: Option<String>,
    page: u32,
    state: State<'_, AuthState>,
) -> Result<PageDto<CommitDto>, CommandError> {
    let repository = RepositoryRef::new(&repository_id, &full_name)?;
    let page = PageNumber::new(page)?;
    let session = session(provider, &state).await?;
    let found = on_provider!(session, |api| api.commits(
        &repository,
        branch.as_deref(),
        page
    ));
    Ok(PageDto::from_page(found))
}

#[tauri::command]
pub async fn get_commit(
    provider: ProviderDto,
    repository_id: String,
    full_name: String,
    sha: String,
    state: State<'_, AuthState>,
) -> Result<CommitDetailDto, CommandError> {
    let repository = RepositoryRef::new(&repository_id, &full_name)?;
    let id = CommitId::new(&sha)?;
    let session = session(provider, &state).await?;
    Ok(on_provider!(session, |api| api.commit(&repository, &id)).into())
}

#[tauri::command]
pub async fn list_branches(
    provider: ProviderDto,
    repository_id: String,
    full_name: String,
    page: u32,
    state: State<'_, AuthState>,
) -> Result<PageDto<BranchDto>, CommandError> {
    let repository = RepositoryRef::new(&repository_id, &full_name)?;
    let page = PageNumber::new(page)?;
    let session = session(provider, &state).await?;
    let found = on_provider!(session, |api| api.branches(&repository, page));
    Ok(PageDto::from_page(found))
}

#[tauri::command]
pub async fn list_events(
    provider: ProviderDto,
    repository_id: String,
    full_name: String,
    page: u32,
    state: State<'_, AuthState>,
) -> Result<PageDto<EventDto>, CommandError> {
    let repository = RepositoryRef::new(&repository_id, &full_name)?;
    let page = PageNumber::new(page)?;
    let session = session(provider, &state).await?;
    let found = on_provider!(session, |api| api.events(&repository, page));
    Ok(PageDto::from_page(found))
}

/// `null` when there is no such branch.
#[tauri::command]
pub async fn get_branch(
    provider: ProviderDto,
    repository_id: String,
    full_name: String,
    name: String,
    state: State<'_, AuthState>,
) -> Result<Option<BranchDto>, CommandError> {
    let repository = RepositoryRef::new(&repository_id, &full_name)?;
    let name = BranchName::new(&name)?;
    let (kind, config) = session(provider, &state).await?;
    let found = match kind {
        ProviderKind::GitHub => GitHub::new(config)?.branch(&repository, &name).await,
        ProviderKind::GitLab | ProviderKind::GitLabServer => {
            GitLab::new(config)?.branch(&repository, &name).await
        }
    };
    match found {
        Ok(branch) => Ok(Some(branch.into())),
        Err(ProviderError::NotFound) => Ok(None),
        Err(error) => Err(error.into()),
    }
}
