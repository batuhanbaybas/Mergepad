use reqwest::header::{ACCEPT, AUTHORIZATION, HeaderMap, HeaderValue};
use reqwest::{Client, Url};
use serde::Deserialize;

use super::config::ProviderConfig;
use super::http;
use crate::domain::error::ProviderError;
use crate::domain::provider::RepositoryProvider;
use crate::domain::repository::{ProviderKind, Repository};

#[derive(Deserialize)]
struct RepositoryResponse {
    id: u64,
    full_name: String,
    html_url: String,
    private: bool,
    description: Option<String>,
}

pub struct GitHub {
    client: Client,
    config: ProviderConfig,
}

impl GitHub {
    pub fn new(config: ProviderConfig) -> Result<Self, ProviderError> {
        Ok(Self {
            client: http::client()?,
            config,
        })
    }

    pub(super) fn client(&self) -> &Client {
        &self.client
    }

    pub(super) fn url(&self, path: &str) -> Result<Url, ProviderError> {
        self.config
            .base_url
            .join(path)
            .map_err(|_| ProviderError::InvalidResponse)
    }

    pub(super) fn headers(&self) -> Result<HeaderMap, ProviderError> {
        let invalid = ProviderError::Unauthorized;
        let mut token = HeaderValue::from_str(&format!("Bearer {}", self.config.token.expose()))
            .map_err(|_| invalid)?;
        token.set_sensitive(true);
        let mut headers = HeaderMap::new();
        headers.insert(AUTHORIZATION, token);
        headers.insert(
            ACCEPT,
            HeaderValue::from_static("application/vnd.github+json"),
        );
        Ok(headers)
    }
}

impl RepositoryProvider for GitHub {
    async fn list_repositories(&self) -> Result<Vec<Repository>, ProviderError> {
        let url = self
            .config
            .base_url
            .join("user/repos?per_page=100")
            .map_err(|_| ProviderError::InvalidResponse)?;
        let host = url.host_str().unwrap_or_default();
        let host = if host == "api.github.com" {
            "github.com"
        } else {
            host
        }
        .to_owned();
        let found: Vec<RepositoryResponse> =
            http::get_all_pages(&self.client, url, &self.headers()?).await?;
        Ok(found
            .into_iter()
            .map(|item| Repository {
                provider: ProviderKind::GitHub,
                host: host.clone(),
                id: item.id.to_string(),
                full_name: item.full_name,
                url: item.html_url,
                is_private: item.private,
                description: item.description,
            })
            .collect())
    }
}

#[cfg(test)]
#[path = "github_tests.rs"]
mod tests;
