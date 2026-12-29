use serde::Deserialize;

use super::github::GitHub;
use super::http;
use crate::domain::error::ProviderError;
use crate::domain::line_comment::DiffRefs;
use crate::domain::page::{Page, PageNumber};
use crate::domain::pull_request::{PullRequest, PullRequestProvider, RepositoryRef};

#[derive(Deserialize)]
pub(super) struct User {
    login: String,
    avatar_url: Option<String>,
}

#[derive(Deserialize)]
struct Branch {
    #[serde(rename = "ref")]
    name: String,
    #[serde(default)]
    sha: String,
}

#[derive(Deserialize)]
pub(super) struct PullResponse {
    number: u64,
    title: String,
    html_url: String,
    /// `null` for deleted accounts.
    user: Option<User>,
    #[serde(default)]
    draft: bool,
    updated_at: String,
    head: Branch,
    base: Branch,
    #[serde(default)]
    requested_reviewers: Vec<User>,
}

pub(super) fn avatar(user: Option<&User>) -> Option<String> {
    user.and_then(|user| user.avatar_url.clone())
}

pub(super) fn login(user: Option<User>) -> String {
    user.map_or_else(|| "ghost".to_owned(), |user| user.login)
}

impl PullResponse {
    pub(super) fn diff_refs(&self) -> Option<DiffRefs> {
        (!self.head.sha.is_empty()).then(|| DiffRefs {
            base: self.base.sha.clone(),
            start: self.base.sha.clone(),
            head: self.head.sha.clone(),
        })
    }
}

impl From<PullResponse> for PullRequest {
    fn from(item: PullResponse) -> Self {
        Self {
            number: item.number,
            title: item.title,
            url: item.html_url,
            author: login(item.user),
            is_draft: item.draft,
            updated_at: item.updated_at,
            source_branch: item.head.name,
            target_branch: item.base.name,
            reviewers: item
                .requested_reviewers
                .into_iter()
                .map(|u| u.login)
                .collect(),
        }
    }
}

impl PullRequestProvider for GitHub {
    async fn list_open(
        &self,
        repository: &RepositoryRef,
        page: PageNumber,
    ) -> Result<Page<PullRequest>, ProviderError> {
        let path = format!("repos/{}/pulls?state=open", repository.full_name());
        let url = self.url(&path)?;
        let found: Page<PullResponse> =
            http::get_page(self.client(), url, &self.headers()?, page).await?;
        Ok(found.map(PullRequest::from))
    }
}

#[cfg(test)]
mod tests {
    use reqwest::Url;
    use serde_json::json;
    use wiremock::matchers::{path, query_param};
    use wiremock::{Mock, MockServer, ResponseTemplate};

    use super::*;
    use crate::infrastructure::config::{ProviderConfig, Token};

    #[tokio::test]
    async fn maps_open_pull_requests() {
        let server = MockServer::start().await;
        let body = json!([{"number": 3, "title": "Fix", "html_url": "https://github.com/a/b/pull/3",
            "user": null, "updated_at": "2026-12-01T00:00:00Z",
            "head": {"ref": "fix"}, "base": {"ref": "main"},
            "requested_reviewers": [{"login": "kim"}]}]);
        Mock::given(path("/repos/acme/api/pulls"))
            .and(query_param("state", "open"))
            .respond_with(ResponseTemplate::new(200).set_body_json(body))
            .mount(&server)
            .await;
        let adapter = GitHub::new(ProviderConfig {
            base_url: Url::parse(&format!("{}/", server.uri())).unwrap(),
            token: Token::new("test-token"),
        })
        .unwrap();

        let repository = RepositoryRef::new("1", "acme/api").unwrap();
        let first = PageNumber::new(1).unwrap();
        let found = adapter.list_open(&repository, first).await.unwrap().items;
        assert_eq!(found[0].author, "ghost");
        assert_eq!(found[0].reviewers, ["kim"]);
    }

    #[tokio::test]
    async fn asks_for_one_page_and_reports_a_next_one() {
        let server = MockServer::start().await;
        let next = format!(
            "<{}/repos/acme/api/pulls?page=3>; rel=\"next\"",
            server.uri()
        );
        Mock::given(path("/repos/acme/api/pulls"))
            .and(query_param("page", "2"))
            .and(query_param("per_page", "25"))
            .respond_with(
                ResponseTemplate::new(200)
                    .insert_header("link", next.as_str())
                    .set_body_json(json!([])),
            )
            .expect(1)
            .mount(&server)
            .await;
        let adapter = GitHub::new(ProviderConfig {
            base_url: Url::parse(&format!("{}/", server.uri())).unwrap(),
            token: Token::new("test-token"),
        })
        .unwrap();

        let repository = RepositoryRef::new("1", "acme/api").unwrap();
        let second = PageNumber::new(2).unwrap();
        let found = adapter.list_open(&repository, second).await.unwrap();
        assert!(found.has_next);
    }
}
