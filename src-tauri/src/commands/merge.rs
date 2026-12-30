//! IPC: `merge_pull_request { …, number, head, method }` and
//! `close_pull_request { …, number }`. Each runs only on a confirmation.
use tauri::State;

use super::auth::AuthState;
use super::error::CommandError;
use super::provider::ProviderDto;
use super::session::provider_config;
use crate::domain::merge::{MergeMethod, MergeProvider};
use crate::domain::pull_request::RepositoryRef;
use crate::domain::repository::ProviderKind;
use crate::infrastructure::{github::GitHub, gitlab::GitLab};

#[tauri::command]
#[allow(clippy::too_many_arguments)] // The IPC contract, one per field.
pub async fn merge_pull_request(
    provider: ProviderDto,
    repository_id: String,
    full_name: String,
    number: u64,
    head: String,
    method: String,
    state: State<'_, AuthState>,
) -> Result<(), CommandError> {
    let repository = RepositoryRef::new(&repository_id, &full_name)?;
    let method = MergeMethod::parse(&method)?;
    let kind = ProviderKind::from(provider);
    let config = provider_config(kind, &state).await?;
    match kind {
        ProviderKind::GitHub => {
            let api = GitHub::new(config)?;
            api.merge(&repository, number, &head, method).await?
        }
        ProviderKind::GitLab | ProviderKind::GitLabServer => {
            let api = GitLab::new(config)?;
            api.merge(&repository, number, &head, method).await?
        }
    }
    Ok(())
}

#[tauri::command]
pub async fn close_pull_request(
    provider: ProviderDto,
    repository_id: String,
    full_name: String,
    number: u64,
    state: State<'_, AuthState>,
) -> Result<(), CommandError> {
    let repository = RepositoryRef::new(&repository_id, &full_name)?;
    let kind = ProviderKind::from(provider);
    let config = provider_config(kind, &state).await?;
    match kind {
        ProviderKind::GitHub => GitHub::new(config)?.close(&repository, number).await?,
        ProviderKind::GitLab | ProviderKind::GitLabServer => {
            GitLab::new(config)?.close(&repository, number).await?
        }
    }
    Ok(())
}
