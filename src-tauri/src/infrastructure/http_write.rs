//! Writes. They are sent once: repeating one could publish it twice.
use reqwest::header::HeaderMap;
use reqwest::{Client, Method, Response, StatusCode, Url};
use serde::de::DeserializeOwned;
use serde_json::Value;

use super::http::classify;
use crate::domain::error::ProviderError;

async fn send(
    client: &Client,
    method: Method,
    url: Url,
    headers: &HeaderMap,
    body: Option<&Value>,
) -> Result<Response, ProviderError> {
    let mut request = client.request(method, url).headers(headers.clone());
    if let Some(body) = body {
        request = request.json(body);
    }
    let response = request.send().await.map_err(|_| ProviderError::Network)?;
    match response.status() {
        status if status.is_success() => Ok(response),
        StatusCode::BAD_REQUEST
        | StatusCode::METHOD_NOT_ALLOWED
        | StatusCode::NOT_ACCEPTABLE
        | StatusCode::CONFLICT
        | StatusCode::UNPROCESSABLE_ENTITY => Err(ProviderError::Rejected),
        // Hidden or missing write access is reported as "not found".
        StatusCode::NOT_FOUND => Err(ProviderError::Forbidden),
        status => Err(classify(status, response.headers())),
    }
}

pub async fn post(
    client: &Client,
    url: Url,
    headers: &HeaderMap,
    body: &Value,
) -> Result<(), ProviderError> {
    send(client, Method::POST, url, headers, Some(body)).await?;
    Ok(())
}

pub async fn put(
    client: &Client,
    url: Url,
    headers: &HeaderMap,
    body: &Value,
) -> Result<(), ProviderError> {
    send(client, Method::PUT, url, headers, Some(body)).await?;
    Ok(())
}

pub async fn patch(
    client: &Client,
    url: Url,
    headers: &HeaderMap,
    body: &Value,
) -> Result<(), ProviderError> {
    send(client, Method::PATCH, url, headers, Some(body)).await?;
    Ok(())
}

/// A POST whose answer is needed, such as a GraphQL query.
pub async fn post_for<T: DeserializeOwned>(
    client: &Client,
    url: Url,
    headers: &HeaderMap,
    body: &Value,
) -> Result<T, ProviderError> {
    send(client, Method::POST, url, headers, Some(body))
        .await?
        .json()
        .await
        .map_err(|_| ProviderError::InvalidResponse)
}

pub async fn delete(client: &Client, url: Url, headers: &HeaderMap) -> Result<(), ProviderError> {
    send(client, Method::DELETE, url, headers, None).await?;
    Ok(())
}
