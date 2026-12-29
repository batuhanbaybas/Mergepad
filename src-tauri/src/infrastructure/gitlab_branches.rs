use reqwest::Url;
use serde::Deserialize;

use super::gitlab::GitLab;
use super::{http, http_write};
use crate::domain::branch::{Branch, BranchName, BranchProvider};
use crate::domain::error::ProviderError;
use crate::domain::pull_request::RepositoryRef;

#[derive(Deserialize)]
struct Head {
    id: String,
}

#[derive(Deserialize)]
pub(super) struct BranchResponse {
    name: String,
    protected: bool,
    default: bool,
    commit: Head,
}

pub(super) fn branch(item: BranchResponse) -> Branch {
    Branch {
        name: item.name,
        is_protected: item.protected,
        is_default: item.default,
        sha: item.commit.id,
    }
}

impl GitLab {
    /// The whole name is one segment: GitLab wants its slashes encoded.
    fn branch_url(
        &self,
        repository: &RepositoryRef,
        name: &BranchName,
    ) -> Result<Url, ProviderError> {
        let path = format!("api/v4/projects/{}/repository/branches", repository.id());
        let mut url = self.url(&path)?;
        url.path_segments_mut()
            .map_err(|()| ProviderError::InvalidResponse)?
            .push(name.as_str());
        Ok(url)
    }
}

impl BranchProvider for GitLab {
    async fn branch(
        &self,
        repository: &RepositoryRef,
        name: &BranchName,
    ) -> Result<Branch, ProviderError> {
        let url = self.branch_url(repository, name)?;
        let found: BranchResponse = http::get_one(self.client(), url, &self.headers()?).await?;
        Ok(branch(found))
    }

    async fn remove_branch(
        &self,
        repository: &RepositoryRef,
        name: &BranchName,
    ) -> Result<(), ProviderError> {
        let url = self.branch_url(repository, name)?;
        http_write::delete(self.client(), url, &self.headers()?).await
    }
}
