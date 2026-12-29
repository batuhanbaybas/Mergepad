use reqwest::Url;
use serde_json::json;
use wiremock::matchers::{body_json, method, path};
use wiremock::{Mock, MockServer, ResponseTemplate};

use super::*;
use crate::infrastructure::config::{ProviderConfig, Token};

async fn answer(verb: &str, route: &str, body: serde_json::Value, status: u16) -> MockServer {
    let server = MockServer::start().await;
    Mock::given(method(verb))
        .and(path(route))
        .and(body_json(body))
        .respond_with(ResponseTemplate::new(status))
        .expect(1)
        .mount(&server)
        .await;
    server
}

fn adapter(server: &MockServer) -> GitHub {
    GitHub::new(ProviderConfig {
        base_url: Url::parse(&format!("{}/", server.uri())).unwrap(),
        token: Token::new("test-token"),
    })
    .unwrap()
}

fn repository() -> RepositoryRef {
    RepositoryRef::new("1", "a/b").unwrap()
}

#[tokio::test]
async fn merges_the_revision_that_was_read() {
    let body = json!({"sha": "abc", "merge_method": "squash"});
    let server = answer("PUT", "/repos/a/b/pulls/3/merge", body, 200).await;
    let (api, repository) = (adapter(&server), repository());
    let merged = api.merge(&repository, 3, "abc", MergeMethod::Squash);
    assert_eq!(merged.await, Ok(()));
}

#[tokio::test]
async fn reports_a_blocked_merge_as_rejected() {
    let body = json!({"sha": "abc", "merge_method": "merge"});
    let server = answer("PUT", "/repos/a/b/pulls/3/merge", body, 405).await;
    let (api, repository) = (adapter(&server), repository());
    let merged = api.merge(&repository, 3, "abc", MergeMethod::Merge);
    assert_eq!(merged.await, Err(ProviderError::Rejected));
}

#[tokio::test]
async fn closes_without_merging() {
    let body = json!({"state": "closed"});
    let server = answer("PATCH", "/repos/a/b/pulls/3", body, 200).await;
    assert_eq!(adapter(&server).close(&repository(), 3).await, Ok(()));
}
