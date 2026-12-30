use crate::domain::auth::{OAuthClient, SessionStore, Token};
use crate::domain::error::ProviderError;

/// Returns a usable access token, refreshing and persisting it when due.
/// Callers serialize calls, because refresh tokens are single-use.
pub async fn access_token<S, O>(store: &S, oauth: &O, now: u64) -> Result<Token, ProviderError>
where
    S: SessionStore,
    O: OAuthClient,
{
    let session = store.load().await?.ok_or(ProviderError::NotSignedIn)?;
    if !session.needs_refresh(now) {
        return Ok(session.access);
    }
    let refresh = session.refresh.ok_or(ProviderError::Unauthorized)?;
    let renewed = match oauth.refresh(&refresh).await {
        // Dead for good: forgetting it brings the sign-in screen back.
        Err(ProviderError::Unauthorized) => {
            store.delete().await?;
            return Err(ProviderError::Unauthorized);
        }
        renewed => renewed?,
    };
    store.save(&renewed).await?;
    Ok(renewed.access)
}

#[cfg(test)]
#[path = "access_token_tests.rs"]
mod tests;
