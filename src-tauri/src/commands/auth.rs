//! IPC: `auth_status`, `start_sign_in`, `poll_sign_in`, `sign_out`, each
//! taking `{ provider }`. Tokens and device codes never reach the frontend.
use std::collections::HashMap;

use serde::Serialize;
use tauri::State;
use tokio::sync::Mutex;

use super::error::CommandError;
use super::provider::{ProviderDto, session_store};
use crate::application::session_cache::SessionCache;
use crate::domain::auth::{OAuthClient, Poll, SessionStore, Token};
use crate::domain::error::ProviderError;
use crate::domain::repository::ProviderKind;
use crate::infrastructure::gitlab_server::ServerStore;
use crate::infrastructure::{config, oauth::DeviceFlow};

#[derive(Default)]
pub struct AuthState {
    pending: Mutex<HashMap<ProviderKind, Token>>,
    /// Serializes token refresh and sign-out.
    pub session: Mutex<()>,
    pub cache: SessionCache,
    pub servers: ServerStore,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DeviceCodeDto {
    user_code: String,
    verification_uri: String,
    expires_in: u64,
    interval: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub enum PollDto {
    Pending,
    SlowDown,
    Authorized,
}

#[tauri::command]
pub async fn auth_status(
    provider: ProviderDto,
    state: State<'_, AuthState>,
) -> Result<bool, CommandError> {
    let store = session_store(provider.into(), &state)?;
    Ok(store.load().await?.is_some())
}

#[tauri::command]
pub async fn start_sign_in(
    provider: ProviderDto,
    state: State<'_, AuthState>,
) -> Result<DeviceCodeDto, CommandError> {
    let kind = ProviderKind::from(provider);
    let code = DeviceFlow::new(config::oauth(kind, &state.servers)?)?
        .start()
        .await?;
    state.pending.lock().await.insert(kind, code.device_code);
    Ok(DeviceCodeDto {
        user_code: code.user_code,
        verification_uri: code.verification_uri,
        expires_in: code.expires_in,
        interval: code.interval,
    })
}

#[tauri::command]
pub async fn poll_sign_in(
    provider: ProviderDto,
    state: State<'_, AuthState>,
) -> Result<PollDto, CommandError> {
    let kind = ProviderKind::from(provider);
    let code = state.pending.lock().await.get(&kind).cloned();
    let code = code.ok_or(ProviderError::CodeExpired)?;
    match DeviceFlow::new(config::oauth(kind, &state.servers)?)?
        .poll(&code)
        .await?
    {
        Poll::Pending => Ok(PollDto::Pending),
        Poll::SlowDown => Ok(PollDto::SlowDown),
        Poll::Authorized(session) => {
            session_store(kind, &state)?.save(&session).await?;
            state.pending.lock().await.remove(&kind);
            Ok(PollDto::Authorized)
        }
    }
}

#[tauri::command]
pub async fn sign_out(
    provider: ProviderDto,
    state: State<'_, AuthState>,
) -> Result<(), CommandError> {
    let kind = ProviderKind::from(provider);
    let _guard = state.session.lock().await;
    state.pending.lock().await.remove(&kind);
    Ok(session_store(kind, &state)?.delete().await?)
}
