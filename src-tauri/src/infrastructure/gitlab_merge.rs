use reqwest::Url;
use serde_json::json;

use super::gitlab::GitLab;
use super::http_write;
use crate::domain::error::ProviderError;
use crate::domain::merge::{MergeMethod, MergeProvider};
use crate::domain::pull_request::RepositoryRef;

impl GitLab {
    fn merge_request_url(
        &self,
        repository: &RepositoryRef,
        route: &str,
    ) -> Result<Url, ProviderError> {
        let id = repository.id();
        self.url(&format!("api/v4/projects/{id}/merge_requests/{route}"))
    }
}

impl MergeProvider for GitLab {
    async fn merge(
        &self,
        repository: &RepositoryRef,
        number: u64,
        head: &str,
        method: MergeMethod,
    ) -> Result<(), ProviderError> {
        // Rebasing is a project setting on GitLab, not a way to merge.
        if method == MergeMethod::Rebase {
            return Err(ProviderError::Rejected);
        }
        let url = self.merge_request_url(repository, &format!("{number}/merge"))?;
        let body = json!({ "sha": head, "squash": method == MergeMethod::Squash });
        http_write::put(self.client(), url, &self.headers()?, &body).await
    }

    async fn close(&self, repository: &RepositoryRef, number: u64) -> Result<(), ProviderError> {
        let url = self.merge_request_url(repository, &number.to_string())?;
        let body = json!({ "state_event": "close" });
        http_write::put(self.client(), url, &self.headers()?, &body).await
    }
}
