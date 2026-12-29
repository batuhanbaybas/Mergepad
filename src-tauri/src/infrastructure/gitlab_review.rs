use serde_json::{Value, json};

use super::gitlab::GitLab;
use super::http_write;
use crate::domain::error::ProviderError;
use crate::domain::line_comment::CommentBody;
use crate::domain::pull_request::RepositoryRef;
use crate::domain::review::{Review, ReviewProvider, ThreadId};

impl GitLab {
    async fn write(
        &self,
        repository: &RepositoryRef,
        number: u64,
        route: &str,
        payload: Value,
    ) -> Result<(), ProviderError> {
        let path = format!(
            "api/v4/projects/{}/merge_requests/{number}/{route}",
            repository.id()
        );
        http_write::post(self.client(), self.url(&path)?, &self.headers()?, &payload).await
    }
}

impl ReviewProvider for GitLab {
    async fn reply(
        &self,
        repository: &RepositoryRef,
        number: u64,
        root: &ThreadId,
        body: &CommentBody,
    ) -> Result<(), ProviderError> {
        let route = format!("discussions/{}/notes", root.as_str());
        self.write(repository, number, &route, json!({ "body": body.as_str() }))
            .await
    }

    async fn set_resolved(
        &self,
        repository: &RepositoryRef,
        number: u64,
        thread: &ThreadId,
        resolved: bool,
    ) -> Result<(), ProviderError> {
        let path = format!(
            "api/v4/projects/{}/merge_requests/{number}/discussions/{}",
            repository.id(),
            thread.as_str()
        );
        let payload = json!({ "resolved": resolved });
        http_write::put(self.client(), self.url(&path)?, &self.headers()?, &payload).await
    }

    async fn comment(
        &self,
        repository: &RepositoryRef,
        number: u64,
        body: &CommentBody,
    ) -> Result<(), ProviderError> {
        let payload = json!({ "body": body.as_str() });
        self.write(repository, number, "notes", payload).await
    }

    /// GitLab's REST API has approvals but no "request changes". An approval
    /// with text posts the text as a comment after approving.
    async fn submit(
        &self,
        repository: &RepositoryRef,
        number: u64,
        head: &str,
        review: &Review,
    ) -> Result<(), ProviderError> {
        match review {
            Review::Approve(body) => {
                let payload = json!({ "sha": head });
                self.write(repository, number, "approve", payload).await?;
                match body {
                    Some(body) => self.comment(repository, number, body).await,
                    None => Ok(()),
                }
            }
            Review::Comment(body) => self.comment(repository, number, body).await,
            Review::RequestChanges(_) => Err(ProviderError::Rejected),
        }
    }
}
