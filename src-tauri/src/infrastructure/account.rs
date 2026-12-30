//! `GET /user` of each provider.
use serde::Deserialize;

use super::github::GitHub;
use super::gitlab::GitLab;
use super::http;
use crate::domain::account::Account;
use crate::domain::error::ProviderError;

#[derive(Deserialize)]
struct GitHubUser {
    login: String,
    name: Option<String>,
    avatar_url: Option<String>,
}

#[derive(Deserialize)]
struct GitLabUser {
    username: String,
    name: Option<String>,
    avatar_url: Option<String>,
}

impl GitHub {
    pub async fn account(&self) -> Result<Account, ProviderError> {
        let user: GitHubUser =
            http::get_one(self.client(), self.url("user")?, &self.headers()?).await?;
        Ok(Account {
            username: user.login,
            name: user.name,
            avatar_url: user.avatar_url,
        })
    }
}

impl GitLab {
    pub async fn account(&self) -> Result<Account, ProviderError> {
        let url = self.url("api/v4/user")?;
        let user: GitLabUser = http::get_one(self.client(), url, &self.headers()?).await?;
        Ok(Account {
            username: user.username,
            name: user.name,
            avatar_url: user.avatar_url,
        })
    }
}

#[cfg(test)]
mod tests {
    use reqwest::Url;
    use serde_json::json;
    use wiremock::matchers::{header, path};
    use wiremock::{Mock, MockServer, ResponseTemplate};

    use super::*;
    use crate::infrastructure::config::{ProviderConfig, Token};

    #[tokio::test]
    async fn says_who_is_signed_in() {
        let server = MockServer::start().await;
        Mock::given(path("/user"))
            .and(header("authorization", "Bearer test-token"))
            .respond_with(
                ResponseTemplate::new(200)
                    .set_body_json(json!({"login": "kim", "name": null, "avatar_url": null})),
            )
            .mount(&server)
            .await;
        let github = GitHub::new(ProviderConfig {
            base_url: Url::parse(&format!("{}/", server.uri())).unwrap(),
            token: Token::new("test-token"),
        })
        .unwrap();
        assert_eq!(github.account().await.unwrap().username, "kim");
    }
}
