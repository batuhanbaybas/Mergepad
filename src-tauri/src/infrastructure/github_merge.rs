use serde_json::json;

use super::github::GitHub;
use super::http_write;
use crate::domain::error::ProviderError;
use crate::domain::merge::{MergeMethod, MergeProvider};
use crate::domain::pull_request::RepositoryRef;

impl MergeProvider for GitHub {
    async fn merge(
        &self,
        repository: &RepositoryRef,
        number: u64,
        head: &str,
        method: MergeMethod,
    ) -> Result<(), ProviderError> {
        let path = format!("repos/{}/pulls/{number}/merge", repository.full_name());
        let method = match method {
            MergeMethod::Merge => "merge",
            MergeMethod::Squash => "squash",
            MergeMethod::Rebase => "rebase",
        };
        let body = json!({ "sha": head, "merge_method": method });
        http_write::put(self.client(), self.url(&path)?, &self.headers()?, &body).await
    }

    async fn close(&self, repository: &RepositoryRef, number: u64) -> Result<(), ProviderError> {
        let path = format!("repos/{}/pulls/{number}", repository.full_name());
        let body = json!({ "state": "closed" });
        http_write::patch(self.client(), self.url(&path)?, &self.headers()?, &body).await
    }
}

#[cfg(test)]
#[path = "github_merge_tests.rs"]
mod tests;
