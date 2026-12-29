use reqwest::Url;
use serde_json::{Value, json};
use wiremock::matchers::path;
use wiremock::{Mock, MockServer, ResponseTemplate};

use super::*;
use crate::infrastructure::config::{ProviderConfig, Token};

async fn serve(server: &MockServer, route: &str, body: Value) {
    Mock::given(path(format!("/api/v4/projects/1/merge_requests/3{route}")))
        .respond_with(ResponseTemplate::new(200).set_body_json(body))
        .mount(server)
        .await;
}

#[tokio::test]
async fn counts_lines_and_drops_system_notes() {
    let server = MockServer::start().await;
    let request = json!({"iid": 3, "title": "Fix", "web_url": "https://gitlab.com/a/b/-/3",
        "author": {"username": "kim"}, "updated_at": "2026-12-01", "source_branch": "fix",
        "target_branch": "main", "description": null});
    serve(&server, "", request).await;
    let diffs = json!([{"old_path": "a", "new_path": "a", "new_file": false,
        "deleted_file": false, "renamed_file": false, "diff": "@@ -1 +1,2 @@\n-x\n+y\n+z\n"}]);
    serve(&server, "/diffs", diffs).await;
    let notes = json!([
        {"author": {"username": "bot"}, "body": "added 1 commit", "created_at": "1", "system": true},
        {"author": {"username": "a"}, "body": "hm", "created_at": "2", "system": false,
         "position": {"new_path": "a", "new_line": 2}}
    ]);
    serve(&server, "/notes", notes).await;
    let adapter = GitLab::new(ProviderConfig {
        base_url: Url::parse(&format!("{}/", server.uri())).unwrap(),
        token: Token::new("test-token"),
    })
    .unwrap();

    let repository = RepositoryRef::new("1", "acme/api").unwrap();
    let detail = adapter.detail(&repository, 3).await.unwrap();
    assert_eq!(
        (detail.files[0].additions, detail.files[0].deletions),
        (2, 1)
    );
    assert_eq!(detail.comments.len(), 1);
    assert_eq!(detail.comments[0].line, Some(2));
}
