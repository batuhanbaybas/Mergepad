use std::sync::Mutex;

use super::*;
use crate::domain::auth::{DeviceAuthorization, Poll, Session};

struct Memory(Mutex<Option<Session>>);

impl SessionStore for Memory {
    async fn load(&self) -> Result<Option<Session>, ProviderError> {
        Ok(self.0.lock().unwrap().clone())
    }
    async fn save(&self, session: &Session) -> Result<(), ProviderError> {
        *self.0.lock().unwrap() = Some(session.clone());
        Ok(())
    }
    async fn delete(&self) -> Result<(), ProviderError> {
        *self.0.lock().unwrap() = None;
        Ok(())
    }
}

struct Refresher;

impl OAuthClient for Refresher {
    async fn start(&self) -> Result<DeviceAuthorization, ProviderError> {
        Err(ProviderError::Network)
    }
    async fn poll(&self, _: &Token) -> Result<Poll, ProviderError> {
        Err(ProviderError::Network)
    }
    async fn refresh(&self, _: &Token) -> Result<Session, ProviderError> {
        Ok(session("new", 10_000))
    }
}

fn session(access: &str, expires_at: u64) -> Session {
    Session {
        access: Token::new(access),
        refresh: Some(Token::new("refresh")),
        expires_at: Some(expires_at),
    }
}

#[tokio::test]
async fn keeps_a_valid_token() {
    let store = Memory(Mutex::new(Some(session("old", 1_000))));
    let token = access_token(&store, &Refresher, 100).await.unwrap();
    assert_eq!(token.expose(), "old");
}

#[tokio::test]
async fn refreshes_and_persists_an_expiring_token() {
    let store = Memory(Mutex::new(Some(session("old", 1_000))));
    let token = access_token(&store, &Refresher, 990).await.unwrap();
    assert_eq!(token.expose(), "new");
    assert_eq!(store.load().await.unwrap(), Some(session("new", 10_000)));
}

#[tokio::test]
async fn requires_sign_in() {
    let store = Memory(Mutex::new(None));
    let result = access_token(&store, &Refresher, 0).await;
    assert_eq!(result, Err(ProviderError::NotSignedIn));
}

struct Refused;

impl OAuthClient for Refused {
    async fn start(&self) -> Result<DeviceAuthorization, ProviderError> {
        Err(ProviderError::Network)
    }
    async fn poll(&self, _: &Token) -> Result<Poll, ProviderError> {
        Err(ProviderError::Network)
    }
    async fn refresh(&self, _: &Token) -> Result<Session, ProviderError> {
        Err(ProviderError::Unauthorized)
    }
}

#[tokio::test]
async fn forgets_a_session_that_cannot_be_renewed() {
    let store = Memory(Mutex::new(Some(session("old", 1_000))));
    let result = access_token(&store, &Refused, 990).await;
    assert_eq!(result, Err(ProviderError::Unauthorized));
    assert_eq!(store.load().await.unwrap(), None);
}
