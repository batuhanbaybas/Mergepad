use reqwest::Url;
use serde_json::json;
use wiremock::matchers::{body_json, method, path};
use wiremock::{Mock, MockServer, ResponseTemplate};

use super::*;
use crate::infrastructure::config::{ProviderConfig, Token};

fn adapter(server: &MockServer) -> GitHub {
    GitHub::new(ProviderConfig {
        base_url: Url::parse(&format!("{}/", server.uri())).unwrap(),
        token: Token::new("test-token"),
    })
    .unwrap()
}

fn repository() -> RepositoryRef {
    RepositoryRef::new("1", "acme/api").unwrap()
}

#[tokio::test]
async fn approves_the_revision_that_was_seen() {
    let server = MockServer::start().await;
    Mock::given(method("POST"))
        .and(path("/repos/acme/api/pulls/3/reviews"))
        .and(body_json(
            json!({"commit_id": "abc", "event": "APPROVE", "body": ""}),
        ))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({})))
        .expect(1)
        .mount(&server)
        .await;
    let api = adapter(&server);
    api.submit(&repository(), 3, "abc", &Review::Approve(None))
        .await
        .unwrap();
}

#[tokio::test]
async fn reports_graphql_errors() {
    let server = MockServer::start().await;
    let answer = json!({"errors": [{"message": "no"}]});
    Mock::given(path("/graphql"))
        .respond_with(ResponseTemplate::new(200).set_body_json(answer))
        .mount(&server)
        .await;
    let thread = ThreadId::new("PRRT_1").unwrap();
    let result = adapter(&server)
        .set_resolved(&repository(), 3, &thread, true)
        .await;
    assert_eq!(result, Err(ProviderError::Rejected));
}
