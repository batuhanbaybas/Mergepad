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
async fn tells_what_concerns_the_user() {
    let server = MockServer::start().await;
    let at = "2026-01-02T00:00:00Z";
    serve(&server, "/user", json!({"login": "me"})).await;
    let open = json!([{"number": 3, "title": "Fix", "head": {"sha": "abc"}}]);
    serve(&server, "/repos/a/b/pulls", open).await;
    let issues = json!([
        {"number": 3, "title": "Fix", "user": {"login": "kim"},
         "created_at": "2025-01-01T00:00:00Z", "pull_request": {}},
        {"number": 4, "title": "An issue", "created_at": at}
    ]);
    serve(&server, "/repos/a/b/issues", issues).await;
    let timeline = json!([
        {"id": 1, "event": "review_requested", "actor": {"login": "kim"},
         "requested_reviewer": {"login": "Me"}, "created_at": at},
        {"id": 2, "event": "review_requested", "actor": {"login": "kim"},
         "requested_reviewer": {"login": "sam"}, "created_at": at},
        {"id": 3, "event": "commented", "actor": {"login": "kim"},
         "body": "@me look", "created_at": at},
        {"id": 4, "event": "reviewed", "user": {"login": "me"},
         "state": "approved", "submitted_at": at},
        {"id": 5, "event": "merged", "actor": {"login": "kim"}, "created_at": at},
        {"id": 6, "event": "closed", "actor": {"login": "kim"}, "created_at": at}
    ]);
    serve(&server, "/repos/a/b/issues/3/timeline", timeline).await;
    serve(&server, "/repos/a/b/pulls/comments", json!([])).await;
    let api = GitHub::new(ProviderConfig {
        base_url: Url::parse(&format!("{}/", server.uri())).unwrap(),
        token: Token::new("test-token"),
    })
    .unwrap();

    let repository = RepositoryRef::new("1", "a/b").unwrap();
    let found = api.collect(&repository, 1_760_000_000).await.unwrap();

    let kinds: Vec<_> = found.activities.iter().map(|a| a.kind).collect();
    assert_eq!(
        kinds,
        [
            ActivityKind::ReviewRequested,
            ActivityKind::Mentioned,
            ActivityKind::Merged
        ]
    );
    assert_eq!(found.heads[&3].sha, "abc");
}
