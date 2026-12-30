use std::collections::HashMap;

use tokio::sync::Mutex;

use crate::domain::auth::{Session, SessionStore};
use crate::domain::error::ProviderError;
use crate::domain::repository::ProviderKind;

/// Sessions kept in memory while the app runs. Reading the OS credential
/// store can prompt the user for a password, so it happens once per provider.
#[derive(Default)]
pub struct SessionCache {
    entries: Mutex<HashMap<ProviderKind, Option<Session>>>,
}

impl SessionCache {
    /// Reads the store again next time, after the account's address changed.
    pub async fn forget(&self, provider: ProviderKind) {
        self.entries.lock().await.remove(&provider);
    }
}

pub struct CachedStore<'a, S> {
    pub cache: &'a SessionCache,
    pub provider: ProviderKind,
    pub inner: S,
}

impl<S: SessionStore + Sync> SessionStore for CachedStore<'_, S> {
    async fn load(&self) -> Result<Option<Session>, ProviderError> {
        // Held across the read so parallel callers cause a single prompt.
        let mut entries = self.cache.entries.lock().await;
        if let Some(found) = entries.get(&self.provider) {
            return Ok(found.clone());
        }
        let found = self.inner.load().await?;
        entries.insert(self.provider, found.clone());
        Ok(found)
    }

    async fn save(&self, session: &Session) -> Result<(), ProviderError> {
        let mut entries = self.cache.entries.lock().await;
        // Kept even if persisting fails: a rotated refresh token is single-use.
        entries.insert(self.provider, Some(session.clone()));
        self.inner.save(session).await
    }

    async fn delete(&self) -> Result<(), ProviderError> {
        let mut entries = self.cache.entries.lock().await;
        self.inner.delete().await?;
        entries.insert(self.provider, None);
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use std::sync::atomic::{AtomicUsize, Ordering};

    use super::*;

    #[derive(Default)]
    struct Counting(AtomicUsize);

    impl SessionStore for &Counting {
        async fn load(&self) -> Result<Option<Session>, ProviderError> {
            self.0.fetch_add(1, Ordering::SeqCst);
            Ok(None)
        }
        async fn save(&self, _: &Session) -> Result<(), ProviderError> {
            Ok(())
        }
        async fn delete(&self) -> Result<(), ProviderError> {
            Ok(())
        }
    }

    #[tokio::test]
    async fn reads_the_store_only_once() {
        let (cache, inner) = (SessionCache::default(), Counting::default());
        let store = CachedStore {
            cache: &cache,
            provider: ProviderKind::GitHub,
            inner: &inner,
        };
        store.load().await.unwrap();
        store.load().await.unwrap();
        assert_eq!(inner.0.load(Ordering::SeqCst), 1);
    }
}
