use std::env;

use reqwest::Url;

use super::gitlab_server::ServerStore;
pub use crate::domain::auth::Token;
use crate::domain::error::ProviderError;
use crate::domain::repository::ProviderKind;

const GITHUB_WEB: &str = "https://github.com";
const GITHUB_API: &str = "https://api.github.com";
const GITLAB_DEFAULT: &str = "https://gitlab.com";

/// Input of a provider API adapter.
#[derive(Debug, Clone)]
pub struct ProviderConfig {
    pub base_url: Url,
    pub token: Token,
}

/// Public OAuth settings of one provider.
#[derive(Debug, Clone)]
pub struct OAuthConfig {
    pub web_url: Url,
    pub code_path: &'static str,
    pub token_path: &'static str,
    pub scope: &'static str,
    pub client_id: String,
}

/// Loads the project `.env` in development builds. Existing process
/// variables win.
pub fn load_env_file() {
    #[cfg(debug_assertions)]
    {
        // A missing file is fine: variables may come from the shell.
        let _ = dotenvy::from_path(concat!(env!("CARGO_MANIFEST_DIR"), "/../.env"));
    }
}

pub fn api_url(provider: ProviderKind, servers: &ServerStore) -> Result<Url, ProviderError> {
    match provider {
        ProviderKind::GitHub => base_url("GITHUB_API_URL", GITHUB_API),
        ProviderKind::GitLab => gitlab_url(),
        ProviderKind::GitLabServer => servers.url(),
    }
}

pub fn web_url(provider: ProviderKind, servers: &ServerStore) -> Result<Url, ProviderError> {
    match provider {
        ProviderKind::GitHub => base_url("GITHUB_URL", GITHUB_WEB),
        ProviderKind::GitLab => gitlab_url(),
        ProviderKind::GitLabServer => servers.url(),
    }
}

pub fn oauth(provider: ProviderKind, servers: &ServerStore) -> Result<OAuthConfig, ProviderError> {
    let (code_path, token_path, scope) = match provider {
        ProviderKind::GitHub => ("login/device/code", "login/oauth/access_token", "repo"),
        ProviderKind::GitLab | ProviderKind::GitLabServer => {
            ("oauth/authorize_device", "oauth/token", "api")
        }
    };
    let client_id = match provider {
        ProviderKind::GitHub => from_env(
            "OAUTH_GITHUB_CLIENT_ID",
            option_env!("OAUTH_GITHUB_CLIENT_ID"),
        )?,
        ProviderKind::GitLab => from_env(
            "OAUTH_GITLAB_CLIENT_ID",
            option_env!("OAUTH_GITLAB_CLIENT_ID"),
        )?,
        ProviderKind::GitLabServer => {
            let server = servers.get().ok_or(ProviderError::NotConfigured {
                variable: "the GitLab server",
            })?;
            server.client_id
        }
    };
    Ok(OAuthConfig {
        web_url: web_url(provider, servers)?,
        code_path,
        token_path,
        scope,
        client_id,
    })
}

fn from_env(variable: &'static str, built_in: Option<&str>) -> Result<String, ProviderError> {
    read(variable)
        .or_else(|| built_in.map(str::to_owned))
        .ok_or(ProviderError::NotConfigured { variable })
}

fn gitlab_url() -> Result<Url, ProviderError> {
    let raw = read("GITLAB_BASE_URL")
        .or_else(|| option_env!("GITLAB_BASE_URL").map(str::to_owned))
        .unwrap_or_else(|| GITLAB_DEFAULT.to_owned());
    base_url("GITLAB_BASE_URL", &raw)
}

fn read(variable: &str) -> Option<String> {
    let value = env::var(variable).ok()?.trim().to_owned();
    (!value.is_empty()).then_some(value)
}

/// Requires HTTPS (HTTP only for loopback) and adds a trailing slash so
/// that relative joins keep any sub-path.
pub(super) fn base_url(variable: &'static str, raw: &str) -> Result<Url, ProviderError> {
    let invalid = ProviderError::InvalidConfig { variable };
    let url =
        Url::parse(&format!("{}/", raw.trim_end_matches('/'))).map_err(|_| invalid.clone())?;
    let loopback = matches!(url.host_str(), Some("localhost" | "127.0.0.1"));
    if url.scheme() == "https" || (url.scheme() == "http" && loopback) {
        Ok(url)
    } else {
        Err(invalid)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_plain_http_for_remote_hosts() {
        assert!(base_url("X", "http://gitlab.example.com").is_err());
    }

    #[test]
    fn keeps_sub_path() {
        let url = base_url("X", "https://example.com/gitlab").unwrap();
        assert_eq!(url.join("api/v4").unwrap().path(), "/gitlab/api/v4");
    }

    #[test]
    fn debug_output_hides_token() {
        assert_eq!(format!("{:?}", Token::new("secret")), "Token(***)");
    }
}
