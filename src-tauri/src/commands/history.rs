//! IPC: `list_commits`, `list_branches`, `list_events`, each taking
//! `{ provider, repositoryId, fullName }`.
use tauri::State;

use super::auth::AuthState;
use super::error::CommandError;
use super::history_dto::{BranchDto, CommitDto, EventDto};
use super::provider::ProviderDto;
use super::session::provider_config;
use crate::domain::history::HistoryProvider;
use crate::domain::pull_request::RepositoryRef;
use crate::domain::repository::ProviderKind;
use crate::infrastructure::{github::GitHub, gitlab::GitLab};

/// Runs one `HistoryProvider` method on the signed-in provider.
macro_rules! history_command {
    ($name:ident, $method:ident, $dto:ty) => {
        #[tauri::command]
        pub async fn $name(
            provider: ProviderDto,
            repository_id: String,
            full_name: String,
            state: State<'_, AuthState>,
        ) -> Result<Vec<$dto>, CommandError> {
            let repository = RepositoryRef::new(&repository_id, &full_name)?;
            let kind = ProviderKind::from(provider);
            let config = provider_config(kind, &state).await?;
            let found = match kind {
                ProviderKind::GitHub => GitHub::new(config)?.$method(&repository).await?,
                ProviderKind::GitLab => GitLab::new(config)?.$method(&repository).await?,
            };
            Ok(found.into_iter().map(<$dto>::from).collect())
        }
    };
}

history_command!(list_commits, commits, CommitDto);
history_command!(list_branches, branches, BranchDto);
history_command!(list_events, events, EventDto);
