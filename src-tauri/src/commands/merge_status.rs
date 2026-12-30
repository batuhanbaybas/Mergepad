//! IPC: `get_merge_status { provider, repositoryId, fullName, number, head }`.
use serde::Serialize;
use tauri::State;

use super::auth::AuthState;
use super::error::CommandError;
use super::provider::ProviderDto;
use super::session::provider_config;
use crate::domain::merge_status::{
    Check, CheckState, MergeStatus, MergeStatusProvider, Mergeability,
};
use crate::domain::pull_request::RepositoryRef;
use crate::domain::repository::ProviderKind;
use crate::infrastructure::{github::GitHub, gitlab::GitLab};

#[derive(Serialize)]
pub struct CheckDto {
    name: String,
    state: &'static str,
    detail: String,
}

#[derive(Serialize)]
pub struct MergeStatusDto {
    mergeability: &'static str,
    checks: Vec<CheckDto>,
}

impl From<Check> for CheckDto {
    fn from(check: Check) -> Self {
        Self {
            name: check.name,
            state: match check.state {
                CheckState::Success => "success",
                CheckState::Failure => "failure",
                CheckState::Pending => "pending",
                CheckState::Neutral => "neutral",
            },
            detail: check.detail,
        }
    }
}

impl From<MergeStatus> for MergeStatusDto {
    fn from(status: MergeStatus) -> Self {
        Self {
            mergeability: match status.mergeability {
                Mergeability::Ready => "ready",
                Mergeability::Conflicts => "conflicts",
                Mergeability::Blocked => "blocked",
                Mergeability::Behind => "behind",
                Mergeability::Draft => "draft",
                Mergeability::Checking => "checking",
            },
            checks: status.checks.into_iter().map(CheckDto::from).collect(),
        }
    }
}

#[tauri::command]
pub async fn get_merge_status(
    provider: ProviderDto,
    repository_id: String,
    full_name: String,
    number: u64,
    head: String,
    state: State<'_, AuthState>,
) -> Result<MergeStatusDto, CommandError> {
    let repository = RepositoryRef::new(&repository_id, &full_name)?;
    let kind = ProviderKind::from(provider);
    let config = provider_config(kind, &state).await?;
    let found = match kind {
        ProviderKind::GitHub => {
            let api = GitHub::new(config)?;
            api.merge_status(&repository, number, &head).await?
        }
        ProviderKind::GitLab | ProviderKind::GitLabServer => {
            let api = GitLab::new(config)?;
            api.merge_status(&repository, number, &head).await?
        }
    };
    Ok(found.into())
}
