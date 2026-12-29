use serde_json::json;
use wiremock::matchers::{method, path};
use wiremock::{Mock, MockServer, ResponseTemplate};

use super::*;
use crate::infrastructure::config::{ProviderConfig, Token};

async fn serve(server: &MockServer, route: &str, body: serde_json::Value) {
    Mock::given(path(route))
        .respond_with(ResponseTemplate::new(200).set_body_json(body))
        .mount(server)
        .await;
}

fn adapter(server: &MockServer) -> GitHub {
    GitHub::new(ProviderConfig {
        base_url: Url::parse(&format!("{}/", server.uri())).unwrap(),
        token: Token::new("test-token"),
    })
    .unwrap()
}

#[tokio::test]
async fn counts_a_deletion_rule_as_protection() {
    let server = MockServer::start().await;
    let found = json!({"name": "release/1", "protected": false, "commit": {"sha": "abc"}});
    serve(&server, "/repos/a/b/branches/release/1", found).await;
    serve(&server, "/repos/a/b", json!({"default_branch": "main"})).await;
    let rules = json!([{"type": "deletion"}]);
    serve(&server, "/repos/a/b/rules/branches/release/1", rules).await;

    let repository = RepositoryRef::new("1", "a/b").unwrap();
    let name = BranchName::new("release/1").unwrap();
    let branch = adapter(&server).branch(&repository, &name).await.unwrap();
    assert!(branch.is_protected);
    assert!(!branch.is_default);
}

#[tokio::test]
async fn deletes_the_git_ref() {
    let server = MockServer::start().await;
    Mock::given(method("DELETE"))
        .and(path("/repos/a/b/git/refs/heads/feature/x"))
        .respond_with(ResponseTemplate::new(204))
        .expect(1)
        .mount(&server)
        .await;
    let repository = RepositoryRef::new("1", "a/b").unwrap();
    let name = BranchName::new("feature/x").unwrap();
    let api = adapter(&server);
    api.remove_branch(&repository, &name).await.unwrap();
}
