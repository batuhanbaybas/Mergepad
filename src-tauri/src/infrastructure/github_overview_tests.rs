use reqwest::Url;
use serde_json::{Value, json};
use wiremock::matchers::path;
use wiremock::{Mock, MockServer, ResponseTemplate};

use super::*;
use crate::infrastructure::config::{ProviderConfig, Token};

async fn serve(server: &MockServer, at: &str, body: Value) {
    Mock::given(path(at))
        .respond_with(ResponseTemplate::new(200).set_body_json(body))
        .mount(server)
        .await;
}

fn pull(number: u64, author: &str, reviewers: &[&str]) -> Value {
    let reviewers: Vec<Value> = reviewers.iter().map(|r| json!({ "login": r })).collect();
    json!({"number": number, "title": "T", "user": {"login": author},
           "updated_at": "2026-12-01T00:00:00Z",
           "head": {"ref": "fix"}, "base": {"ref": "main"}, "requested_reviewers": reviewers})
}

fn review(who: &str, state: &str) -> Value {
    json!({"user": {"login": who}, "state": state})
}

async fn read(server: &MockServer) -> Result<Overview, ProviderError> {
    let adapter = GitHub::new(ProviderConfig {
        base_url: Url::parse(&format!("{}/", server.uri())).unwrap(),
        token: Token::new("test-token"),
    })
    .unwrap();
    let repository = RepositoryRef::new("1", "acme/api").unwrap();
    adapter.overview(&repository).await
}

#[tokio::test]
async fn finds_what_waits_for_the_user() {
    let server = MockServer::start().await;
    serve(&server, "/user", json!({"login": "me"})).await;
    let open = json!([
        pull(1, "ada", &["Me"]),
        pull(2, "me", &[]),
        pull(3, "me", &[]),
        pull(4, "me", &["kim"]),
        pull(5, "ada", &[]),
    ]);
    serve(&server, "/repos/acme/api/pulls", open).await;
    // A later comment does not take the verdict back.
    let asked = json!([
        review("kim", "CHANGES_REQUESTED"),
        review("kim", "COMMENTED")
    ]);
    serve(&server, "/repos/acme/api/pulls/2/reviews", asked).await;
    let settled = json!([
        review("kim", "CHANGES_REQUESTED"),
        review("kim", "APPROVED")
    ]);
    serve(&server, "/repos/acme/api/pulls/3/reviews", settled).await;
    let again = json!([review("kim", "CHANGES_REQUESTED")]);
    serve(&server, "/repos/acme/api/pulls/4/reviews", again).await;

    let found = read(&server).await.unwrap();
    assert_eq!(found.open, 5);
    let waiting: Vec<_> = found
        .waiting
        .iter()
        .map(|w| (w.request.number, w.reason))
        .collect();
    assert_eq!(
        waiting,
        [(1, Reason::ReviewRequested), (2, Reason::ChangesRequested)]
    );
    let others: Vec<_> = found
        .others
        .iter()
        .map(|o| (o.request.number, o.mine))
        .collect();
    assert_eq!(others, [(3, true), (4, true), (5, false)]);
}

#[tokio::test]
async fn looks_up_a_bounded_number_of_own_requests() {
    let server = MockServer::start().await;
    serve(&server, "/user", json!({"login": "me"})).await;
    let open: Vec<Value> = (1..=22).map(|n| pull(n, "me", &[])).collect();
    serve(&server, "/repos/acme/api/pulls", json!(open)).await;
    Mock::given(wiremock::matchers::path_regex("/reviews$"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!([])))
        .expect(OWN_CHECKED as u64)
        .mount(&server)
        .await;

    assert_eq!(read(&server).await.unwrap().unchecked, 2);
}

#[tokio::test]
async fn reports_the_rate_limit_instead_of_a_partial_answer() {
    let server = MockServer::start().await;
    serve(&server, "/user", json!({"login": "me"})).await;
    serve(
        &server,
        "/repos/acme/api/pulls",
        json!([pull(1, "me", &[])]),
    )
    .await;
    Mock::given(path("/repos/acme/api/pulls/1/reviews"))
        .respond_with(ResponseTemplate::new(429))
        .mount(&server)
        .await;

    let expected = ProviderError::RateLimited {
        retry_after_secs: None,
    };
    assert_eq!(read(&server).await, Err(expected));
}
