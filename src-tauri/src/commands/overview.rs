//! IPC: `get_repository_overview { provider, repositoryId, fullName }`.
use tauri::State;

use super::auth::AuthState;
use super::error::CommandError;
use super::provider::ProviderDto;
use super::session::provider_config;
use crate::domain::overview::{Overview, OverviewSource};
use crate::domain::pull_request::RepositoryRef;
use crate::domain::repository::ProviderKind;
use crate::infrastructure::{github::GitHub, gitlab::GitLab};

#[tauri::command]
pub async fn get_repository_overview(
    provider: ProviderDto,
    repository_id: String,
    full_name: String,
    state: State<'_, AuthState>,
) -> Result<Overview, CommandError> {
    let repository = RepositoryRef::new(&repository_id, &full_name)?;
    let kind = ProviderKind::from(provider);
    let config = provider_config(kind, &state).await?;
    Ok(match kind {
        ProviderKind::GitHub => GitHub::new(config)?.overview(&repository).await?,
        ProviderKind::GitLab | ProviderKind::GitLabServer => {
            GitLab::new(config)?.overview(&repository).await?
        }
    })
}
