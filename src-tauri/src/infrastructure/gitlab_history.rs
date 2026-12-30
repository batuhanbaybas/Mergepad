use serde::Deserialize;

use super::gitlab::GitLab;
use super::gitlab_branches::{BranchResponse, branch};
use super::gitlab_detail::{DiffResponse, file};
use super::gitlab_events::{EventResponse, event};
use super::http;
use crate::domain::branch::Branch;
use crate::domain::error::ProviderError;
use crate::domain::history::{Commit, CommitDetail, CommitId, Event, HistoryProvider};
use crate::domain::page::{Page, PageNumber};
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

impl HistoryProvider for GitLab {
    async fn commits(
        &self,
        repository: &RepositoryRef,
        branch: Option<&str>,
        page: PageNumber,
    ) -> Result<Page<Commit>, ProviderError> {
        let path = format!("api/v4/projects/{}/repository/commits", repository.id());
        let mut url = self.url(&path)?;
        if let Some(branch) = branch {
            url.query_pairs_mut().append_pair("ref_name", branch);
        }
        let found: Page<CommitResponse> =
            http::get_page(self.client(), url, &self.headers()?, page).await?;
        Ok(found.map(|item| Commit {
            sha: item.id,
            title: item.title,
            author: item.author_name,
            // GitLab's commits carry no picture.
            avatar_url: None,
            committed_at: item.committed_date,
            url: item.web_url,
        }))
    }

    async fn branches(
        &self,
        repository: &RepositoryRef,
        page: PageNumber,
    ) -> Result<Page<Branch>, ProviderError> {
        let path = format!("api/v4/projects/{}/repository/branches", repository.id());
        let url = self.url(&path)?;
        let found: Page<BranchResponse> =
            http::get_page(self.client(), url, &self.headers()?, page).await?;
        Ok(found.map(branch))
    }

    async fn events(
        &self,
        repository: &RepositoryRef,
        page: PageNumber,
    ) -> Result<Page<Event>, ProviderError> {
        let url = self.url(&format!("api/v4/projects/{}/events", repository.id()))?;
        let found: Page<EventResponse> =
            http::get_page(self.client(), url, &self.headers()?, page).await?;
        Ok(found.map(event))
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
            avatar_url: None,
            committed_at: found.committed_date,
            files: diffs.into_iter().map(file).collect(),
        })
    }
}
