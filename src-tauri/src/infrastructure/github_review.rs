use serde_json::json;

use super::github::GitHub;
use super::http_write;
use crate::domain::error::ProviderError;
use crate::domain::line_comment::CommentBody;
use crate::domain::pull_request::RepositoryRef;
use crate::domain::review::{Review, ReviewProvider, ThreadId};

impl GitHub {
    async fn write(
        &self,
        repository: &RepositoryRef,
        route: &str,
        payload: serde_json::Value,
    ) -> Result<(), ProviderError> {
        let url = self.url(&format!("repos/{}/{route}", repository.full_name()))?;
        http_write::post(self.client(), url, &self.headers()?, &payload).await
    }
}

impl ReviewProvider for GitHub {
    async fn reply(
        &self,
        repository: &RepositoryRef,
        number: u64,
        root: &ThreadId,
        body: &CommentBody,
    ) -> Result<(), ProviderError> {
        let route = format!("pulls/{number}/comments/{}/replies", root.as_str());
        self.write(repository, &route, json!({ "body": body.as_str() }))
            .await
    }

    async fn set_resolved(
        &self,
        _repository: &RepositoryRef,
        _number: u64,
        thread: &ThreadId,
        resolved: bool,
    ) -> Result<(), ProviderError> {
        self.resolve(thread.as_str(), resolved).await
    }

    async fn comment(
        &self,
        repository: &RepositoryRef,
        number: u64,
        body: &CommentBody,
    ) -> Result<(), ProviderError> {
        let route = format!("issues/{number}/comments");
        self.write(repository, &route, json!({ "body": body.as_str() }))
            .await
    }

    async fn submit(
        &self,
        repository: &RepositoryRef,
        number: u64,
        head: &str,
        review: &Review,
    ) -> Result<(), ProviderError> {
        let (event, body) = match review {
            Review::Approve(body) => ("APPROVE", body.as_ref()),
            Review::RequestChanges(body) => ("REQUEST_CHANGES", Some(body)),
            Review::Comment(body) => ("COMMENT", Some(body)),
        };
        let payload = json!({
            "commit_id": head,
            "event": event,
            "body": body.map_or("", CommentBody::as_str),
        });
        self.write(repository, &format!("pulls/{number}/reviews"), payload)
            .await
    }
}

#[cfg(test)]
#[path = "github_review_tests.rs"]
mod tests;
