//! IPC: `list_repositories { provider }` -> `RepositoryDto[]` | `CommandError`.
use serde::Serialize;
use tauri::State;

use super::auth::AuthState;
use super::error::CommandError;
use super::provider::ProviderDto;
use super::session::provider_config;
use crate::application::list_repositories::list_repositories as list;
use crate::domain::repository::{ProviderKind, Repository};
use crate::infrastructure::{github::GitHub, gitlab::GitLab};

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RepositoryDto {
    provider: ProviderDto,
    host: String,
    id: String,
    full_name: String,
    url: String,
    is_private: bool,
    description: Option<String>,
}

impl From<Repository> for RepositoryDto {
    fn from(repository: Repository) -> Self {
        Self {
            provider: match repository.provider {
                ProviderKind::GitHub => ProviderDto::GitHub,
                ProviderKind::GitLab => ProviderDto::GitLab,
                ProviderKind::GitLabServer => ProviderDto::GitLabServer,
            },
            host: repository.host,
            id: repository.id,
            full_name: repository.full_name,
            url: repository.url,
            is_private: repository.is_private,
            description: repository.description,
        }
    }
}

#[tauri::command]
pub async fn list_repositories(
    provider: ProviderDto,
    state: State<'_, AuthState>,
) -> Result<Vec<RepositoryDto>, CommandError> {
    let kind = ProviderKind::from(provider);
    let config = provider_config(kind, &state).await?;
    let repositories = match kind {
        ProviderKind::GitHub => list(&GitHub::new(config)?).await?,
        ProviderKind::GitLab | ProviderKind::GitLabServer => list(&GitLab::new(config)?).await?,
    };
    // Both GitLabs share an adapter; only the caller knows which was asked.
    Ok(repositories
        .into_iter()
        .map(|repository| Repository {
            provider: kind,
            ..repository
        })
        .map(RepositoryDto::from)
        .collect())
}
