use serde::{Deserialize, Serialize};

use crate::application::session_cache::{CachedStore, SessionCache};
use crate::domain::error::ProviderError;
use crate::domain::repository::ProviderKind;
use crate::infrastructure::{config, keychain::Keychain};

#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ProviderDto {
    GitHub,
    GitLab,
}

impl From<ProviderDto> for ProviderKind {
    fn from(provider: ProviderDto) -> Self {
        match provider {
            ProviderDto::GitHub => Self::GitHub,
            ProviderDto::GitLab => Self::GitLab,
        }
    }
}

/// The provider's session in the keychain, read through the in-memory cache.
pub fn session_store(
    provider: ProviderKind,
    cache: &SessionCache,
) -> Result<CachedStore<'_, Keychain>, ProviderError> {
    let url = config::web_url(provider)?;
    Ok(CachedStore {
        cache,
        provider,
        inner: Keychain::new(format!("{provider:?}:{url}")),
    })
}
