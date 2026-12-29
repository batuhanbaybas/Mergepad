use reqwest::Url;
use serde_json::{Value, json};
use wiremock::matchers::path;
use wiremock::{Mock, MockServer, ResponseTemplate};

use super::*;
use crate::infrastructure::config::{ProviderConfig, Token};

async fn serve(server: &MockServer, route: &str, body: Value) {
    Mock::given(path(format!("/repos/acme/api{route}")))
        .respond_with(ResponseTemplate::new(200).set_body_json(body))
        .mount(server)
        .await;
}

#[tokio::test]
async fn merges_comments_and_reviews_in_time_order() {
    let server = MockServer::start().await;
    let pull = json!({"number": 3, "title": "Fix", "html_url": "https://github.com/a/b/pull/3",
        "user": {"login": "kim"}, "updated_at": "2026-12-01T00:00:00Z",
        "head": {"ref": "fix"}, "base": {"ref": "main"}, "body": "Why"});
    serve(&server, "/pulls/3", pull).await;
    let files = json!([{"filename": "a.rs", "status": "added", "additions": 1,
        "deletions": 0, "patch": "+x"}]);
    serve(&server, "/pulls/3/files", files).await;
    let talk = json!([{"user": {"login": "a"}, "body": "later", "created_at": "2026-12-03"}]);
    serve(&server, "/issues/3/comments", talk).await;
    serve(&server, "/pulls/3/comments", json!([])).await;
    let reviews = json!([
        {"user": {"login": "b"}, "body": "", "state": "APPROVED", "submitted_at": "2026-12-02"},
        {"user": {"login": "c"}, "body": "draft", "state": "PENDING"}
    ]);
    serve(&server, "/pulls/3/reviews", reviews).await;
    let adapter = GitHub::new(ProviderConfig {
        base_url: Url::parse(&format!("{}/", server.uri())).unwrap(),
        token: Token::new("test-token"),
    })
    .unwrap();

    let repository = RepositoryRef::new("1", "acme/api").unwrap();
    let detail = adapter.detail(&repository, 3).await.unwrap();
    assert_eq!(detail.description, "Why");
    assert_eq!(detail.files[0].status, FileStatus::Added);
    let authors: Vec<_> = detail.comments.iter().map(|c| c.author.as_str()).collect();
    assert_eq!(authors, ["b", "a"]);
}
