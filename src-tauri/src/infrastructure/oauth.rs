//! OAuth 2.0 device authorization grant (RFC 8628) for GitHub and GitLab.
use reqwest::header::ACCEPT;
use reqwest::{Client, StatusCode, Url};
use serde::Deserialize;
use serde::de::DeserializeOwned;

use super::config::OAuthConfig;
use super::{http, time};
use crate::domain::auth::{DeviceAuthorization, OAuthClient, Poll, Session, Token};
use crate::domain::error::ProviderError;

const DEVICE_GRANT: &str = "urn:ietf:params:oauth:grant-type:device_code";

#[derive(Deserialize)]
#[serde(untagged)]
enum CodeAnswer {
    Code(CodeResponse),
    Refused { error: String },
}

#[derive(Deserialize)]
struct CodeResponse {
    device_code: String,
    user_code: String,
    verification_uri: String,
    expires_in: u64,
    interval: Option<u64>,
}

/// GitHub reports errors with status 200, GitLab with 400.
#[derive(Deserialize)]
struct TokenResponse {
    access_token: Option<String>,
    refresh_token: Option<String>,
    expires_in: Option<u64>,
    error: Option<String>,
}

pub struct DeviceFlow {
    client: Client,
    config: OAuthConfig,
}

impl DeviceFlow {
    pub fn new(config: OAuthConfig) -> Result<Self, ProviderError> {
        Ok(Self {
            client: http::client()?,
            config,
        })
    }

    async fn post<T: DeserializeOwned>(
        &self,
        path: &str,
        form: &[(&str, &str)],
    ) -> Result<T, ProviderError> {
        let url = self
            .config
            .web_url
            .join(path)
            .map_err(|_| ProviderError::InvalidResponse)?;
        let response = self
            .client
            .post(url)
            .header(ACCEPT, "application/json")
            .form(form)
            .send()
            .await
            .map_err(|_| ProviderError::Network)?;
        match response.status() {
            status if status.is_server_error() => Err(ProviderError::Unavailable),
            StatusCode::TOO_MANY_REQUESTS => Err(ProviderError::RateLimited {
                retry_after_secs: None,
            }),
            _ => response
                .json()
                .await
                .map_err(|_| ProviderError::InvalidResponse),
        }
    }

    async fn token(&self, form: &[(&str, &str)]) -> Result<Poll, ProviderError> {
        let body: TokenResponse = self.post(self.config.token_path, form).await?;
        if let Some(access) = body.access_token {
            return Ok(Poll::Authorized(Session {
                access: Token::new(access),
                refresh: body.refresh_token.map(Token::new),
                expires_at: body.expires_in.map(|secs| time::unix_now() + secs),
            }));
        }
        match body.error.as_deref() {
            Some("authorization_pending") => Ok(Poll::Pending),
            Some("slow_down") => Ok(Poll::SlowDown),
            Some(error) => Err(refusal(error)),
            None => Err(ProviderError::InvalidResponse),
        }
    }
}

fn refusal(error: &str) -> ProviderError {
    match error {
        "access_denied" => ProviderError::AccessDenied,
        "expired_token" => ProviderError::CodeExpired,
        // GitHub refuses a renewal without a client secret, which a
        // desktop app cannot hold: only signing in again helps.
        "invalid_grant" | "bad_refresh_token" | "incorrect_client_credentials" => {
            ProviderError::Unauthorized
        }
        // A wrong ID, a confidential app, or device flow switched off.
        "invalid_client" | "unauthorized_client" | "device_flow_disabled" => {
            ProviderError::AppRefused
        }
        _ => ProviderError::InvalidResponse,
    }
}

impl OAuthClient for DeviceFlow {
    async fn start(&self) -> Result<DeviceAuthorization, ProviderError> {
        let form = [
            ("client_id", self.config.client_id.as_str()),
            ("scope", self.config.scope),
        ];
        let body = match self.post(self.config.code_path, &form).await? {
            CodeAnswer::Code(body) => body,
            CodeAnswer::Refused { error } => return Err(refusal(&error)),
        };
        // The user is sent here, so it must belong to the provider.
        let target =
            Url::parse(&body.verification_uri).map_err(|_| ProviderError::InvalidResponse)?;
        if target.origin() != self.config.web_url.origin() {
            return Err(ProviderError::InvalidResponse);
        }
        Ok(DeviceAuthorization {
            device_code: Token::new(body.device_code),
            user_code: body.user_code,
            verification_uri: body.verification_uri,
            expires_in: body.expires_in,
            interval: body.interval.unwrap_or(5),
        })
    }

    async fn poll(&self, code: &Token) -> Result<Poll, ProviderError> {
        self.token(&[
            ("client_id", self.config.client_id.as_str()),
            ("device_code", code.expose()),
            ("grant_type", DEVICE_GRANT),
        ])
        .await
    }

    async fn refresh(&self, token: &Token) -> Result<Session, ProviderError> {
        let form = [
            ("client_id", self.config.client_id.as_str()),
            ("refresh_token", token.expose()),
            ("grant_type", "refresh_token"),
        ];
        match self.token(&form).await? {
            Poll::Authorized(session) => Ok(session),
            Poll::Pending | Poll::SlowDown => Err(ProviderError::InvalidResponse),
        }
    }
}

#[cfg(test)]
#[path = "oauth_tests.rs"]
mod tests;
