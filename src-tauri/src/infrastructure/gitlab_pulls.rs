use serde::Deserialize;

use super::gitlab::GitLab;
use super::http;
use crate::domain::error::ProviderError;
use crate::domain::page::{Page, PageNumber};
use crate::domain::pull_request::{PullRequest, PullRequestProvider, RepositoryRef};

#[derive(Deserialize)]
pub(super) struct User {
    pub(super) username: String,
    pub(super) avatar_url: Option<String>,
}

#[derive(Deserialize)]
pub(super) struct MergeRequestResponse {
    iid: u64,
    title: String,
    web_url: String,
    author: User,
    #[serde(default)]
    draft: bool,
    updated_at: String,
    source_branch: String,
    target_branch: String,
    #[serde(default)]
    reviewers: Vec<User>,
}

impl From<MergeRequestResponse> for PullRequest {
    fn from(item: MergeRequestResponse) -> Self {
        Self {
            number: item.iid,
            title: item.title,
            url: item.web_url,
            author: item.author.username,
            is_draft: item.draft,
            updated_at: item.updated_at,
            source_branch: item.source_branch,
            target_branch: item.target_branch,
            reviewers: item.reviewers.into_iter().map(|u| u.username).collect(),
        }
    }
}

impl PullRequestProvider for GitLab {
    async fn list_open(
        &self,
        repository: &RepositoryRef,
        page: PageNumber,
    ) -> Result<Page<PullRequest>, ProviderError> {
        let path = format!(
            "api/v4/projects/{}/merge_requests?state=opened",
            repository.id()
        );
        let url = self.url(&path)?;
        let found: Page<MergeRequestResponse> =
            http::get_page(self.client(), url, &self.headers()?, page).await?;
        Ok(found.map(PullRequest::from))
    }
}
