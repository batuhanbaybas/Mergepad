use reqwest::header::{AUTHORIZATION, HeaderMap, HeaderValue};
use reqwest::{Client, Url};
use serde::Deserialize;

use super::config::ProviderConfig;
use super::http;
use crate::domain::error::ProviderError;
use crate::domain::provider::RepositoryProvider;
use crate::domain::repository::{ProviderKind, Repository};

#[derive(Deserialize)]
struct ProjectResponse {
    id: u64,
    path_with_namespace: String,
    web_url: String,
    visibility: String,
    description: Option<String>,
}

pub struct GitLab {
    client: Client,
    config: ProviderConfig,
}

impl GitLab {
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
        Ok(headers)
    }
}

impl RepositoryProvider for GitLab {
    async fn list_repositories(&self) -> Result<Vec<Repository>, ProviderError> {
        let base = &self.config.base_url;
        let url = base
            .join("api/v4/projects?membership=true&per_page=100")
            .map_err(|_| ProviderError::InvalidResponse)?;
        let host = base.host_str().unwrap_or_default().to_owned();
        let found: Vec<ProjectResponse> =
            http::get_all_pages(&self.client, url, &self.headers()?).await?;
        Ok(found
            .into_iter()
            .map(|item| Repository {
                provider: ProviderKind::GitLab,
                host: host.clone(),
                id: item.id.to_string(),
                full_name: item.path_with_namespace,
                url: item.web_url,
                is_private: item.visibility != "public",
                description: item.description,
            })
            .collect())
    }
}

#[cfg(test)]
mod tests {
    use serde_json::json;
    use wiremock::matchers::{header, path};
    use wiremock::{Mock, MockServer, ResponseTemplate};

    use super::*;
    use crate::infrastructure::config::Token;

    #[tokio::test]
    async fn maps_projects_under_a_sub_path() {
        let server = MockServer::start().await;
        let body = json!([{"id": 7, "path_with_namespace": "acme/api",
            "web_url": "https://gitlab.example/acme/api", "visibility": "internal"}]);
        Mock::given(path("/gitlab/api/v4/projects"))
            .and(header("authorization", "Bearer test-token"))
            .respond_with(ResponseTemplate::new(200).set_body_json(body))
            .mount(&server)
            .await;
        let adapter = GitLab::new(ProviderConfig {
            base_url: Url::parse(&format!("{}/gitlab/", server.uri())).unwrap(),
            token: Token::new("test-token"),
        })
        .unwrap();

        let found = adapter.list_repositories().await.unwrap();
        assert_eq!(found[0].full_name, "acme/api");
        assert!(found[0].is_private);
    }
}
