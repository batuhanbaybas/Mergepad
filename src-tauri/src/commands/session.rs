use super::auth::AuthState;
use super::provider::session_store;
use crate::application::access_token::access_token;
use crate::domain::error::ProviderError;
use crate::domain::repository::ProviderKind;
use crate::infrastructure::config::{self, ProviderConfig};
use crate::infrastructure::{oauth::DeviceFlow, time};

/// API settings carrying the signed-in user's current token.
pub async fn provider_config(
    kind: ProviderKind,
    state: &AuthState,
) -> Result<ProviderConfig, ProviderError> {
    let _guard = state.session.lock().await;
    let oauth = DeviceFlow::new(config::oauth(kind)?)?;
    let token = access_token(
        &session_store(kind, &state.cache)?,
        &oauth,
        time::unix_now(),
    )
    .await?;
    Ok(ProviderConfig {
        base_url: config::api_url(kind)?,
        token,
    })
}
