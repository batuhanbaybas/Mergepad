//! IPC: `get_gitlab_server`, `set_gitlab_server { server }`; `null` removes it.
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, State};

use super::auth::AuthState;
use super::error::CommandError;
use super::inbox_state::InboxState;
use super::provider::session_store;
use crate::domain::auth::SessionStore;
use crate::domain::repository::ProviderKind;
use crate::infrastructure::gitlab_server::GitLabServer;

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ServerDto {
    url: String,
    client_id: String,
}

#[tauri::command]
pub fn get_gitlab_server(state: State<'_, AuthState>) -> Option<ServerDto> {
    state.servers.get().map(|server| ServerDto {
        url: server.url,
        client_id: server.client_id,
    })
}

/// Another address is another account: the old session and the old server's
/// notifications go with it.
#[tauri::command]
pub async fn set_gitlab_server(
    server: Option<ServerDto>,
    app: AppHandle,
    state: State<'_, AuthState>,
    inbox: State<'_, InboxState>,
) -> Result<(), CommandError> {
    let kind = ProviderKind::GitLabServer;
    let server = server
        .map(|s| GitLabServer::new(&s.url, &s.client_id))
        .transpose()?;
    {
        let _guard = state.session.lock().await;
        if state.servers.get().is_some() {
            session_store(kind, &state)?.delete().await?;
        }
        state.servers.set(server)?;
        state.cache.forget(kind).await;
    }
    inbox.change(|inbox| inbox.forget(kind)).await?;
    let _ = app.emit("inbox-changed", ());
    Ok(())
}
