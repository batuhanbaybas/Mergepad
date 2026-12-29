//! OS credential store (macOS Keychain, Windows Credential Manager, Secret Service).
use keyring::{Entry, Error};
use serde::{Deserialize, Serialize};

use crate::domain::auth::{Session, SessionStore, Token};
use crate::domain::error::ProviderError;

const SERVICE: &str = "com.batuhan.mergepad";

#[derive(Serialize, Deserialize)]
struct Stored {
    access: String,
    refresh: Option<String>,
    expires_at: Option<u64>,
}

pub struct Keychain {
    account: String,
}

impl Keychain {
    /// The account includes the host, so a token is never sent elsewhere.
    pub fn new(account: String) -> Self {
        Self { account }
    }

    async fn run<T: Send + 'static>(
        &self,
        operation: impl FnOnce(Entry) -> Result<T, ProviderError> + Send + 'static,
    ) -> Result<T, ProviderError> {
        let account = self.account.clone();
        tokio::task::spawn_blocking(move || {
            let entry = Entry::new(SERVICE, &account).map_err(|_| ProviderError::Storage)?;
            operation(entry)
        })
        .await
        .map_err(|_| ProviderError::Storage)?
    }
}

impl SessionStore for Keychain {
    async fn load(&self) -> Result<Option<Session>, ProviderError> {
        self.run(|entry| match entry.get_password() {
            Ok(json) => {
                let stored: Stored =
                    serde_json::from_str(&json).map_err(|_| ProviderError::Storage)?;
                Ok(Some(Session {
                    access: Token::new(stored.access),
                    refresh: stored.refresh.map(Token::new),
                    expires_at: stored.expires_at,
                }))
            }
            Err(Error::NoEntry) => Ok(None),
            Err(_) => Err(ProviderError::Storage),
        })
        .await
    }

    async fn save(&self, session: &Session) -> Result<(), ProviderError> {
        let stored = Stored {
            access: session.access.expose().to_owned(),
            refresh: session.refresh.as_ref().map(|t| t.expose().to_owned()),
            expires_at: session.expires_at,
        };
        let json = serde_json::to_string(&stored).map_err(|_| ProviderError::Storage)?;
        self.run(move |entry| {
            entry
                .set_password(&json)
                .map_err(|_| ProviderError::Storage)
        })
        .await
    }

    async fn delete(&self) -> Result<(), ProviderError> {
        self.run(|entry| match entry.delete_credential() {
            Ok(()) | Err(Error::NoEntry) => Ok(()),
            Err(_) => Err(ProviderError::Storage),
        })
        .await
    }
}
