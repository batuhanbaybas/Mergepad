//! IPC: `list_commits` (optional `branch`), `get_commit` (`sha`),
//! `list_branches`, `list_events`; all take `{ provider, repositoryId, fullName }`.
use tauri::State;

use super::auth::AuthState;
use super::error::CommandError;
use super::history_dto::{BranchDto, CommitDetailDto, CommitDto, EventDto};
use super::provider::ProviderDto;
use super::session::provider_config;
use crate::domain::history::{CommitId, HistoryProvider};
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
            ProviderKind::GitLab => {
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
    state: State<'_, AuthState>,
) -> Result<Vec<CommitDto>, CommandError> {
    let repository = RepositoryRef::new(&repository_id, &full_name)?;
    let session = session(provider, &state).await?;
    let found = on_provider!(session, |api| api.commits(&repository, branch.as_deref()));
    Ok(found.into_iter().map(CommitDto::from).collect())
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
    state: State<'_, AuthState>,
) -> Result<Vec<BranchDto>, CommandError> {
    let repository = RepositoryRef::new(&repository_id, &full_name)?;
    let session = session(provider, &state).await?;
    let found = on_provider!(session, |api| api.branches(&repository));
    Ok(found.into_iter().map(BranchDto::from).collect())
}

#[tauri::command]
pub async fn list_events(
    provider: ProviderDto,
    repository_id: String,
    full_name: String,
    state: State<'_, AuthState>,
) -> Result<Vec<EventDto>, CommandError> {
    let repository = RepositoryRef::new(&repository_id, &full_name)?;
    let session = session(provider, &state).await?;
    let found = on_provider!(session, |api| api.events(&repository));
    Ok(found.into_iter().map(EventDto::from).collect())
}
