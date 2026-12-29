use serde::Deserialize;

use super::gitlab::GitLab;
use super::gitlab_detail::{DiffResponse, file};
use super::gitlab_events::{EventResponse, event};
use super::http;
use crate::domain::error::ProviderError;
use crate::domain::history::{Branch, Commit, CommitDetail, CommitId, Event, HistoryProvider};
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
struct CommitFull {
    message: String,
    author_name: String,
    committed_date: String,
}

#[derive(Deserialize)]
struct BranchResponse {
    name: String,
    protected: bool,
}

impl HistoryProvider for GitLab {
    async fn commits(
        &self,
        repository: &RepositoryRef,
        branch: Option<&str>,
    ) -> Result<Vec<Commit>, ProviderError> {
        let path = format!(
            "api/v4/projects/{}/repository/commits?per_page=50",
            repository.id()
        );
        let mut url = self.url(&path)?;
        if let Some(branch) = branch {
            url.query_pairs_mut().append_pair("ref_name", branch);
        }
        let found: Vec<CommitResponse> =
            http::get_one(self.client(), url, &self.headers()?).await?;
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

    async fn commit(
        &self,
        repository: &RepositoryRef,
        id: &CommitId,
    ) -> Result<CommitDetail, ProviderError> {
        let base = format!(
            "api/v4/projects/{}/repository/commits/{}",
            repository.id(),
            id.as_str()
        );
        let headers = self.headers()?;
        let found: CommitFull = http::get_one(self.client(), self.url(&base)?, &headers).await?;
        let url = self.url(&format!("{base}/diff?per_page=100"))?;
        let diffs: Vec<DiffResponse> = http::get_all_pages(self.client(), url, &headers).await?;
        Ok(CommitDetail {
            message: found.message,
            author: found.author_name,
            committed_at: found.committed_date,
            files: diffs.into_iter().map(file).collect(),
        })
    }
}
