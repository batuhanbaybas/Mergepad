//! IPC: `delete_branch { provider, repositoryId, fullName, name, seenSha }`.
//! `list_branches` lives with the other history commands.
use tauri::State;

use super::auth::AuthState;
use super::error::CommandError;
use super::provider::ProviderDto;
use super::session::provider_config;
use crate::application::delete_branch::delete_branch as run;
use crate::domain::branch::BranchName;
use crate::domain::pull_request::RepositoryRef;
use crate::domain::repository::ProviderKind;
use crate::infrastructure::{github::GitHub, gitlab::GitLab};

/// Runs only when the user confirms the deletion.
#[tauri::command]
pub async fn delete_branch(
    provider: ProviderDto,
    repository_id: String,
    full_name: String,
    name: String,
    seen_sha: String,
    state: State<'_, AuthState>,
) -> Result<(), CommandError> {
    let repository = RepositoryRef::new(&repository_id, &full_name)?;
    let name = BranchName::new(&name)?;
    let kind = ProviderKind::from(provider);
    let config = provider_config(kind, &state).await?;
    match kind {
        ProviderKind::GitHub => run(&GitHub::new(config)?, &repository, &name, &seen_sha).await?,
        ProviderKind::GitLab | ProviderKind::GitLabServer => {
            run(&GitLab::new(config)?, &repository, &name, &seen_sha).await?
        }
    }
    Ok(())
}
