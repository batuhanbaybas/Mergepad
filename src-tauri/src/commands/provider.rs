use serde::{Deserialize, Serialize};

use super::auth::AuthState;
use crate::application::session_cache::CachedStore;
use crate::domain::error::ProviderError;
use crate::domain::repository::ProviderKind;
use crate::infrastructure::{config, keychain::Keychain};

#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
#[allow(clippy::enum_variant_names)] // They are the products' names.
pub enum ProviderDto {
    GitHub,
    GitLab,
    #[serde(rename = "gitlabServer")]
    GitLabServer,
}

impl From<ProviderDto> for ProviderKind {
    fn from(provider: ProviderDto) -> Self {
        match provider {
            ProviderDto::GitHub => Self::GitHub,
            ProviderDto::GitLab => Self::GitLab,
            ProviderDto::GitLabServer => Self::GitLabServer,
        }
    }
}

/// The provider's session in the keychain, read through the in-memory cache.
pub fn session_store(
    provider: ProviderKind,
    state: &AuthState,
) -> Result<CachedStore<'_, Keychain>, ProviderError> {
    let url = config::web_url(provider, &state.servers)?;
    Ok(CachedStore {
        cache: &state.cache,
        provider,
        inner: Keychain::new(format!("{provider:?}:{url}")),
    })
}
