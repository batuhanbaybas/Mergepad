use serde::Deserialize;

use super::gitlab::GitLab;
use super::gitlab_events::{EventResponse, event};
use super::http;
use crate::domain::error::ProviderError;
use crate::domain::history::{Branch, Commit, Event, HistoryProvider};
use crate::domain::pull_request::RepositoryRef;

#[derive(Deserialize)]
struct CommitResponse {
    id: String,
    title: String,
    author_name: String,
    committed_date: String,
    web_url: String,
}

#[derive(Deserialize)]
struct BranchResponse {
    name: String,
    protected: bool,
}

impl HistoryProvider for GitLab {
    async fn commits(&self, repository: &RepositoryRef) -> Result<Vec<Commit>, ProviderError> {
        let path = format!(
            "api/v4/projects/{}/repository/commits?per_page=50",
            repository.id()
        );
        let found: Vec<CommitResponse> =
            http::get_one(self.client(), self.url(&path)?, &self.headers()?).await?;
        Ok(found
            .into_iter()
            .map(|item| Commit {
                sha: item.id,
                title: item.title,
                author: item.author_name,
                committed_at: item.committed_date,
                url: item.web_url,
            })
            .collect())
    }

    async fn branches(&self, repository: &RepositoryRef) -> Result<Vec<Branch>, ProviderError> {
        let path = format!(
            "api/v4/projects/{}/repository/branches?per_page=100",
            repository.id()
        );
        let found: Vec<BranchResponse> =
            http::get_all_pages(self.client(), self.url(&path)?, &self.headers()?).await?;
        Ok(found
            .into_iter()
            .map(|item| Branch {
                name: item.name,
                is_protected: item.protected,
            })
            .collect())
    }

    async fn events(&self, repository: &RepositoryRef) -> Result<Vec<Event>, ProviderError> {
        let path = format!("api/v4/projects/{}/events?per_page=50", repository.id());
        let found: Vec<EventResponse> =
            http::get_one(self.client(), self.url(&path)?, &self.headers()?).await?;
        Ok(found.into_iter().map(event).collect())
    }
}
