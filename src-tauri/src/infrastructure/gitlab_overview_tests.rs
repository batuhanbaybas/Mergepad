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

fn request(iid: u64, author: &str, reviewers: &[&str]) -> Value {
    let reviewers: Vec<Value> = reviewers.iter().map(|r| json!({ "username": r })).collect();
    json!({"iid": iid, "title": "T", "author": {"username": author},
           "updated_at": "2026-12-01T00:00:00Z", "source_branch": "fix",
           "target_branch": "main", "reviewers": reviewers})
}

fn state(who: &str, state: &str) -> Value {
    json!({"user": {"username": who}, "state": state})
}

#[tokio::test]
async fn skips_what_the_user_already_reviewed() {
    let server = MockServer::start().await;
    serve(&server, "/api/v4/user", json!({"username": "me"})).await;
    let open = json!([
        request(1, "ada", &["me"]),
        request(2, "ada", &["me"]),
        request(3, "me", &["kim"]),
        request(4, "ada", &["me"]),
    ]);
    let project = "/api/v4/projects/7/merge_requests";
    serve(&server, project, open).await;
    let at = |n: u64| format!("{project}/{n}/reviewers");
    serve(&server, &at(1), json!([state("me", "unreviewed")])).await;
    serve(&server, &at(2), json!([state("me", "approved")])).await;
    serve(&server, &at(3), json!([state("kim", "requested_changes")])).await;
    // Nothing served for 4: a server without this address.

    let adapter = GitLab::new(ProviderConfig {
        base_url: Url::parse(&format!("{}/", server.uri())).unwrap(),
        token: Token::new("test-token"),
    })
    .unwrap();
    let repository = RepositoryRef::new("7", "acme/api").unwrap();
    let found = adapter.overview(&repository).await.unwrap();

    let waiting: Vec<_> = found
        .waiting
        .iter()
        .map(|w| (w.request.number, w.reason))
        .collect();
    assert_eq!(
        waiting,
        [
            (1, Reason::ReviewRequested),
            (3, Reason::ChangesRequested),
            (4, Reason::ReviewRequested)
        ]
    );
    let others: Vec<_> = found.others.iter().map(|o| o.request.number).collect();
    assert_eq!(others, [2]);
}
