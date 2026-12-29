use serde::Deserialize;

use super::github::GitHub;
use super::github_detail::{FileResponse, file};
use super::github_events::{EventResponse, event};
use super::github_pulls::{User, login};
use super::http;
use crate::domain::error::ProviderError;
use crate::domain::history::{Branch, Commit, CommitDetail, CommitId, Event, HistoryProvider};
use crate::domain::pull_request::RepositoryRef;

#[derive(Deserialize)]
struct Signature {
    name: String,
    date: String,
}

#[derive(Deserialize)]
struct CommitBody {
    message: String,
    author: Signature,
}

#[derive(Deserialize)]
struct CommitResponse {
    sha: String,
    html_url: String,
    commit: CommitBody,
    /// `null` when the email matches no account.
    author: Option<User>,
}

#[derive(Deserialize)]
struct CommitDetailResponse {
    commit: CommitBody,
    /// `null` when the email matches no account.
    author: Option<User>,
    #[serde(default)]
    files: Vec<FileResponse>,
}

#[derive(Deserialize)]
struct BranchResponse {
    name: String,
    protected: bool,
}

impl HistoryProvider for GitHub {
    async fn commits(
        &self,
        repository: &RepositoryRef,
        branch: Option<&str>,
    ) -> Result<Vec<Commit>, ProviderError> {
        let path = format!("repos/{}/commits?per_page=50", repository.full_name());
        let mut url = self.url(&path)?;
        if let Some(branch) = branch {
            url.query_pairs_mut().append_pair("sha", branch);
        }
        let found: Vec<CommitResponse> =
            http::get_one(self.client(), url, &self.headers()?).await?;
        Ok(found
            .into_iter()
            .map(|item| Commit {
                title: item
                    .commit
                    .message
                    .lines()
                    .next()
                    .unwrap_or_default()
                    .to_owned(),
                author: match item.author {
                    Some(user) => login(Some(user)),
                    None => item.commit.author.name,
                },
                committed_at: item.commit.author.date,
                sha: item.sha,
                url: item.html_url,
            })
            .collect())
    }

    async fn branches(&self, repository: &RepositoryRef) -> Result<Vec<Branch>, ProviderError> {
        let path = format!("repos/{}/branches?per_page=100", repository.full_name());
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
        let path = format!("repos/{}/events?per_page=50", repository.full_name());
        let found: Vec<EventResponse> =
            http::get_one(self.client(), self.url(&path)?, &self.headers()?).await?;
        Ok(found.into_iter().map(event).collect())
    }

    /// GitHub returns at most the first 300 files here.
    async fn commit(
        &self,
        repository: &RepositoryRef,
        id: &CommitId,
    ) -> Result<CommitDetail, ProviderError> {
        let path = format!("repos/{}/commits/{}", repository.full_name(), id.as_str());
        let found: CommitDetailResponse =
            http::get_one(self.client(), self.url(&path)?, &self.headers()?).await?;
        Ok(CommitDetail {
            author: match found.author {
                Some(user) => login(Some(user)),
                None => found.commit.author.name,
            },
            committed_at: found.commit.author.date,
            message: found.commit.message,
            files: found.files.into_iter().map(file).collect(),
        })
    }
}
