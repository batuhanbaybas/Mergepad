use serde::Deserialize;

use super::github::GitHub;
use super::github_branches::{BranchResponse, branch};
use super::github_detail::{FileResponse, file};
use super::github_events::{EventResponse, event};
use super::github_pulls::{User, avatar, login};
use super::http;
use crate::domain::branch::Branch;
use crate::domain::error::ProviderError;
use crate::domain::history::{Commit, CommitDetail, CommitId, Event, HistoryProvider};
use crate::domain::page::{Page, PageNumber};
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

impl HistoryProvider for GitHub {
    async fn commits(
        &self,
        repository: &RepositoryRef,
        branch: Option<&str>,
        page: PageNumber,
    ) -> Result<Page<Commit>, ProviderError> {
        let path = format!("repos/{}/commits", repository.full_name());
        let mut url = self.url(&path)?;
        if let Some(branch) = branch {
            url.query_pairs_mut().append_pair("sha", branch);
        }
        let found: Page<CommitResponse> =
            http::get_page(self.client(), url, &self.headers()?, page).await?;
        Ok(found.map(|item| Commit {
            title: item
                .commit
                .message
                .lines()
                .next()
                .unwrap_or_default()
                .to_owned(),
            avatar_url: avatar(item.author.as_ref()),
            author: match item.author {
                Some(user) => login(Some(user)),
                None => item.commit.author.name,
            },
            committed_at: item.commit.author.date,
            sha: item.sha,
            url: item.html_url,
        }))
    }

    async fn branches(
        &self,
        repository: &RepositoryRef,
        page: PageNumber,
    ) -> Result<Page<Branch>, ProviderError> {
        let path = format!("repos/{}/branches", repository.full_name());
        let url = self.url(&path)?;
        let found: Page<BranchResponse> =
            http::get_page(self.client(), url, &self.headers()?, page).await?;
        let default = self.default_branch(repository).await?;
        Ok(found.map(|item| branch(item, &default)))
    }

    async fn events(
        &self,
        repository: &RepositoryRef,
        page: PageNumber,
    ) -> Result<Page<Event>, ProviderError> {
        let url = self.url(&format!("repos/{}/events", repository.full_name()))?;
        let found: Page<EventResponse> =
            http::get_page(self.client(), url, &self.headers()?, page).await?;
        Ok(found.map(event))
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
            avatar_url: avatar(found.author.as_ref()),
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
