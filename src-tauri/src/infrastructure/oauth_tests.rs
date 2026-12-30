use serde_json::{Value, json};
use wiremock::matchers::method;
use wiremock::{Mock, MockServer, ResponseTemplate};

use super::*;

async fn flow(status: u16, body: Value) -> (MockServer, DeviceFlow) {
    let server = MockServer::start().await;
    Mock::given(method("POST"))
        .respond_with(ResponseTemplate::new(status).set_body_json(body))
        .mount(&server)
        .await;
    let flow = DeviceFlow::new(OAuthConfig {
        web_url: Url::parse(&format!("{}/", server.uri())).unwrap(),
        code_path: "code",
        token_path: "token",
        scope: "read_api",
        client_id: "client".to_owned(),
    })
    .unwrap();
    (server, flow)
}

#[tokio::test]
async fn keeps_waiting_while_pending() {
    let (_server, flow) = flow(400, json!({"error": "authorization_pending"})).await;
    assert_eq!(flow.poll(&Token::new("d")).await, Ok(Poll::Pending));
}

#[tokio::test]
async fn reports_a_denied_request() {
    let (_server, flow) = flow(200, json!({"error": "access_denied"})).await;
    let result = flow.poll(&Token::new("d")).await;
    assert_eq!(result, Err(ProviderError::AccessDenied));
}

#[tokio::test]
async fn rejects_a_foreign_verification_page() {
    let body = json!({"device_code": "d", "user_code": "U",
        "verification_uri": "https://evil.example/device", "expires_in": 900});
    let (_server, flow) = flow(200, body).await;
    let result = flow.start().await.map(|code| code.user_code);
    assert_eq!(result, Err(ProviderError::InvalidResponse));
}

#[tokio::test]
async fn a_refused_renewal_asks_to_sign_in_again() {
    let (_server, flow) = flow(200, json!({"error": "incorrect_client_credentials"})).await;
    let result = flow.refresh(&Token::new("r")).await.map(|_| ());
    assert_eq!(result, Err(ProviderError::Unauthorized));
}

#[tokio::test]
async fn says_when_the_application_is_refused() {
    let (_server, flow) = flow(401, json!({"error": "invalid_client"})).await;
    let result = flow.start().await.map(|code| code.user_code);
    assert_eq!(result, Err(ProviderError::AppRefused));
}
