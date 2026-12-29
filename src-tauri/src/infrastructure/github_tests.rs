use reqwest::Url;
use serde_json::{Value, json};
use wiremock::matchers::{header, method, path, query_param, query_param_is_missing};
use wiremock::{Mock, MockServer, ResponseTemplate};

use super::*;
use crate::infrastructure::config::Token;

fn adapter(server: &MockServer) -> GitHub {
    GitHub::new(ProviderConfig {
        base_url: Url::parse(&format!("{}/", server.uri())).unwrap(),
        token: Token::new("test-token"),
    })
    .unwrap()
}

fn repo(id: u64) -> Value {
    json!({"id": id, "full_name": format!("acme/{id}"), "html_url": "https://github.com/acme",
           "private": true, "description": null})
}

async fn respond(server: &MockServer, template: ResponseTemplate) {
    Mock::given(method("GET"))
        .respond_with(template)
        .mount(server)
        .await;
}

#[tokio::test]
async fn follows_every_page() {
    let server = MockServer::start().await;
    let next = format!("<{}/user/repos?page=2>; rel=\"next\"", server.uri());
    Mock::given(path("/user/repos"))
        .and(query_param_is_missing("page"))
        .and(header("authorization", "Bearer test-token"))
        .respond_with(
            ResponseTemplate::new(200)
                .insert_header("link", next.as_str())
                .set_body_json(json!([repo(1)])),
        )
        .mount(&server)
        .await;
    Mock::given(query_param("page", "2"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!([repo(2)])))
        .mount(&server)
        .await;

    let found = adapter(&server).list_repositories().await.unwrap();
    assert_eq!(found.len(), 2);
}

#[tokio::test]
async fn refuses_to_send_token_to_another_origin() {
    let server = MockServer::start().await;
    let template = ResponseTemplate::new(200)
        .insert_header("link", "<https://evil.example/next>; rel=\"next\"")
        .set_body_json(json!([repo(1)]));
    respond(&server, template).await;

    let result = adapter(&server).list_repositories().await;
    assert_eq!(result, Err(ProviderError::InvalidResponse));
}

#[tokio::test]
async fn reports_revoked_token() {
    let server = MockServer::start().await;
    respond(&server, ResponseTemplate::new(401)).await;

    let result = adapter(&server).list_repositories().await;
    assert_eq!(result, Err(ProviderError::Unauthorized));
}

#[tokio::test]
async fn reports_rate_limit() {
    let server = MockServer::start().await;
    respond(
        &server,
        ResponseTemplate::new(429).insert_header("retry-after", "30"),
    )
    .await;

    let result = adapter(&server).list_repositories().await;
    let expected = ProviderError::RateLimited {
        retry_after_secs: Some(30),
    };
    assert_eq!(result, Err(expected));
}
