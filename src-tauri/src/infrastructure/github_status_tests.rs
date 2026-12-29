use reqwest::Url;
use serde_json::{Value, json};
use wiremock::matchers::path;
use wiremock::{Mock, MockServer, ResponseTemplate};

use super::*;
use crate::infrastructure::config::{ProviderConfig, Token};

async fn serve(server: &MockServer, route: &str, body: Value) {
    Mock::given(path(route))
        .respond_with(ResponseTemplate::new(200).set_body_json(body))
        .mount(server)
        .await;
}

#[tokio::test]
async fn reports_conflicts_and_both_kinds_of_check() {
    let server = MockServer::start().await;
    serve(
        &server,
        "/repos/a/b/pulls/3",
        json!({"mergeable_state": "dirty"}),
    )
    .await;
    let runs = json!({"check_runs": [
        {"name": "build", "status": "completed", "conclusion": "success"},
        {"name": "test", "status": "in_progress", "conclusion": null}
    ]});
    serve(&server, "/repos/a/b/commits/abc/check-runs", runs).await;
    let statuses = json!({"statuses": [{"context": "lint", "state": "failure"}]});
    serve(&server, "/repos/a/b/commits/abc/status", statuses).await;
    let api = GitHub::new(ProviderConfig {
        base_url: Url::parse(&format!("{}/", server.uri())).unwrap(),
        token: Token::new("test-token"),
    })
    .unwrap();

    let repository = RepositoryRef::new("1", "a/b").unwrap();
    let found = api.merge_status(&repository, 3, "abc").await.unwrap();

    assert_eq!(found.mergeability, Mergeability::Conflicts);
    let states: Vec<_> = found.checks.iter().map(|c| c.state).collect();
    assert_eq!(
        states,
        [
            CheckState::Success,
            CheckState::Pending,
            CheckState::Failure
        ]
    );
}
