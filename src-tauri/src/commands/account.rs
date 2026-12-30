//! IPC: `get_account { provider }`.
use serde::Serialize;
use tauri::State;

use super::auth::AuthState;
use super::error::CommandError;
use super::provider::ProviderDto;
use super::session::provider_config;
use crate::domain::repository::ProviderKind;
use crate::infrastructure::{github::GitHub, gitlab::GitLab};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AccountDto {
    username: String,
    name: Option<String>,
    avatar_url: Option<String>,
}

#[tauri::command]
pub async fn get_account(
    provider: ProviderDto,
    state: State<'_, AuthState>,
) -> Result<AccountDto, CommandError> {
    let kind = ProviderKind::from(provider);
    let config = provider_config(kind, &state).await?;
    let account = match kind {
        ProviderKind::GitHub => GitHub::new(config)?.account().await?,
        ProviderKind::GitLab | ProviderKind::GitLabServer => GitLab::new(config)?.account().await?,
    };
    Ok(AccountDto {
        username: account.username,
        name: account.name,
        avatar_url: account.avatar_url,
    })
}
