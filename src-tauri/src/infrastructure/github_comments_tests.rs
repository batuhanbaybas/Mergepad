use reqwest::Url;
use serde_json::json;
use wiremock::matchers::{body_json, method, path};
use wiremock::{Mock, MockServer, ResponseTemplate};

use super::*;
use crate::domain::line_comment::DiffRefs;
use crate::infrastructure::config::{ProviderConfig, Token};

fn adapter(server: &MockServer) -> GitHub {
    GitHub::new(ProviderConfig {
        base_url: Url::parse(&format!("{}/", server.uri())).unwrap(),
        token: Token::new("test-token"),
    })
    .unwrap()
}

fn request() -> (RepositoryRef, CommentTarget, LineAnchor, CommentBody) {
    let refs = DiffRefs {
        base: "b".to_owned(),
        start: "b".to_owned(),
        head: "abc".to_owned(),
    };
    let anchor = LineAnchor {
        path: "a.rs".to_owned(),
        old_path: "a.rs".to_owned(),
        old_line: Some(4),
        new_line: None,
        position: 2,
    };
    (
        RepositoryRef::new("1", "acme/api").unwrap(),
        CommentTarget::PullRequest {
            number: 3,
            refs: Some(refs),
        },
        anchor,
        CommentBody::new("Why?").unwrap(),
    )
}

#[tokio::test]
async fn posts_a_comment_on_a_removed_line_once() {
    let server = MockServer::start().await;
    Mock::given(method("POST"))
        .and(path("/repos/acme/api/pulls/3/comments"))
        .and(body_json(json!({"body": "Why?", "commit_id": "abc",
            "path": "a.rs", "line": 4, "side": "LEFT"})))
        .respond_with(ResponseTemplate::new(201).set_body_json(json!({})))
        .expect(1)
        .mount(&server)
        .await;
    let (repository, target, anchor, body) = request();
    let api = adapter(&server);
    api.add_line_comment(&repository, &target, &anchor, &body)
        .await
        .unwrap();
}

#[tokio::test]
async fn does_not_retry_a_failed_post() {
    let server = MockServer::start().await;
    Mock::given(method("POST"))
        .respond_with(ResponseTemplate::new(502))
        .expect(1)
        .mount(&server)
        .await;
    let (repository, target, anchor, body) = request();
    let result = adapter(&server)
        .add_line_comment(&repository, &target, &anchor, &body)
        .await;
    assert_eq!(result, Err(ProviderError::Unavailable));
}
