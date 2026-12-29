//! Shared HTTP rules for provider adapters.
use std::time::Duration;

use reqwest::header::{HeaderMap, LINK, RETRY_AFTER};
use reqwest::{Client, Response, StatusCode, Url, redirect};
use serde::de::DeserializeOwned;
use serde_json::Value;

use crate::domain::error::ProviderError;

const MAX_PAGES: usize = 200;
const MAX_ATTEMPTS: u32 = 3;

/// Redirects are disabled so auth headers never follow to another host.
pub fn client() -> Result<Client, ProviderError> {
    Client::builder()
        .user_agent("mergepad")
        .timeout(Duration::from_secs(20))
        .redirect(redirect::Policy::none())
        .build()
        .map_err(|_| ProviderError::Network)
}

/// Follows `Link: rel="next"` until the last page.
pub async fn get_all_pages<T: DeserializeOwned>(
    client: &Client,
    first: Url,
    headers: &HeaderMap,
) -> Result<Vec<T>, ProviderError> {
    let mut items = Vec::new();
    let mut next = Some(first.clone());
    for _ in 0..MAX_PAGES {
        let Some(url) = next.take() else {
            return Ok(items);
        };
        let response = get_with_retry(client, url, headers).await?;
        next = next_page(response.headers(), &first)?;
        let page: Vec<T> = response
            .json()
            .await
            .map_err(|_| ProviderError::InvalidResponse)?;
        items.extend(page);
    }
    match next {
        None => Ok(items),
        Some(_) => Err(ProviderError::InvalidResponse),
    }
}

/// A single object, with the same retry and error rules as lists.
pub async fn get_one<T: DeserializeOwned>(
    client: &Client,
    url: Url,
    headers: &HeaderMap,
) -> Result<T, ProviderError> {
    get_with_retry(client, url, headers)
        .await?
        .json()
        .await
        .map_err(|_| ProviderError::InvalidResponse)
}

/// Sends once: repeating a write could publish it twice.
pub async fn post(
    client: &Client,
    url: Url,
    headers: &HeaderMap,
    body: &Value,
) -> Result<(), ProviderError> {
    let response = client
        .post(url)
        .headers(headers.clone())
        .json(body)
        .send()
        .await
        .map_err(|_| ProviderError::Network)?;
    match response.status() {
        status if status.is_success() => Ok(()),
        StatusCode::BAD_REQUEST | StatusCode::UNPROCESSABLE_ENTITY => Err(ProviderError::Rejected),
        // Hidden or missing write access is reported as "not found".
        StatusCode::NOT_FOUND => Err(ProviderError::Forbidden),
        status => Err(classify(status, response.headers())),
    }
}

/// Retries only transient failures (transport errors and 5xx).
async fn get_with_retry(
    client: &Client,
    url: Url,
    headers: &HeaderMap,
) -> Result<Response, ProviderError> {
    let mut attempt = 1;
    loop {
        let result = client
            .get(url.clone())
            .headers(headers.clone())
            .send()
            .await;
        let failure = match result {
            Ok(response) if response.status().is_success() => return Ok(response),
            Ok(response) => classify(response.status(), response.headers()),
            Err(_) => ProviderError::Network,
        };
        let transient = matches!(failure, ProviderError::Network | ProviderError::Unavailable);
        if !transient || attempt == MAX_ATTEMPTS {
            return Err(failure);
        }
        tokio::time::sleep(Duration::from_millis(250 << attempt)).await;
        attempt += 1;
    }
}

fn classify(status: StatusCode, headers: &HeaderMap) -> ProviderError {
    let number = |name: &str| headers.get(name)?.to_str().ok()?.parse::<u64>().ok();
    let retry_after_secs = number(RETRY_AFTER.as_str());
    // GitHub reports an exhausted quota as 403.
    let exhausted = number("x-ratelimit-remaining") == Some(0) || retry_after_secs.is_some();
    match status {
        StatusCode::UNAUTHORIZED => ProviderError::Unauthorized,
        StatusCode::TOO_MANY_REQUESTS => ProviderError::RateLimited { retry_after_secs },
        StatusCode::FORBIDDEN if exhausted => ProviderError::RateLimited { retry_after_secs },
        StatusCode::FORBIDDEN => ProviderError::Forbidden,
        status if status.is_server_error() => ProviderError::Unavailable,
        _ => ProviderError::InvalidResponse,
    }
}

/// A next link pointing at another origin is rejected: it would receive the token.
fn next_page(headers: &HeaderMap, origin: &Url) -> Result<Option<Url>, ProviderError> {
    let Some(link) = headers.get(LINK).and_then(|value| value.to_str().ok()) else {
        return Ok(None);
    };
    let Some(target) = link
        .split(',')
        .find(|part| part.contains("rel=\"next\""))
        .and_then(|part| part.split_once('<')?.1.split_once('>'))
    else {
        return Ok(None);
    };
    let url = Url::parse(target.0).map_err(|_| ProviderError::InvalidResponse)?;
    if url.origin() == origin.origin() {
        Ok(Some(url))
    } else {
        Err(ProviderError::InvalidResponse)
    }
}
