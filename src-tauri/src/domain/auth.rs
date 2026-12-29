use std::fmt;
use std::future::Future;

use super::error::ProviderError;

/// A secret whose `Debug` output is redacted.
#[derive(Clone, PartialEq, Eq)]
pub struct Token(String);

impl Token {
    pub fn new(value: impl Into<String>) -> Self {
        Self(value.into())
    }

    pub fn expose(&self) -> &str {
        &self.0
    }
}

impl fmt::Debug for Token {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter.write_str("Token(***)")
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Session {
    pub access: Token,
    pub refresh: Option<Token>,
    /// Unix seconds; `None` when the token does not expire.
    pub expires_at: Option<u64>,
}

impl Session {
    const MARGIN_SECS: u64 = 60;

    pub fn needs_refresh(&self, now: u64) -> bool {
        self.expires_at
            .is_some_and(|expiry| now + Self::MARGIN_SECS >= expiry)
    }
}

/// An in-progress device authorization.
#[derive(Debug, Clone)]
pub struct DeviceAuthorization {
    pub device_code: Token,
    pub user_code: String,
    pub verification_uri: String,
    pub expires_in: u64,
    pub interval: u64,
}

#[derive(Debug, PartialEq, Eq)]
pub enum Poll {
    Pending,
    SlowDown,
    Authorized(Session),
}

pub trait OAuthClient {
    fn start(&self) -> impl Future<Output = Result<DeviceAuthorization, ProviderError>> + Send;
    fn poll(&self, code: &Token) -> impl Future<Output = Result<Poll, ProviderError>> + Send;
    fn refresh(&self, token: &Token)
    -> impl Future<Output = Result<Session, ProviderError>> + Send;
}

/// Secure persistence for one signed-in session.
pub trait SessionStore {
    fn load(&self) -> impl Future<Output = Result<Option<Session>, ProviderError>> + Send;
    fn save(&self, session: &Session) -> impl Future<Output = Result<(), ProviderError>> + Send;
    fn delete(&self) -> impl Future<Output = Result<(), ProviderError>> + Send;
}
