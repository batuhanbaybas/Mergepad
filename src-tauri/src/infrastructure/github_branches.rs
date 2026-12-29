use reqwest::Url;
use serde::Deserialize;

use super::github::GitHub;
use super::{http, http_write};
use crate::domain::branch::{Branch, BranchName, BranchProvider};
use crate::domain::error::ProviderError;
use crate::domain::pull_request::RepositoryRef;

#[derive(Deserialize)]
struct Head {
    sha: String,
}

#[derive(Deserialize)]
pub(super) struct BranchResponse {
    name: String,
    protected: bool,
    commit: Head,
}

#[derive(Deserialize)]
struct RepositoryResponse {
    default_branch: String,
}

#[derive(Deserialize)]
struct Rule {
    #[serde(rename = "type")]
    kind: String,
}

impl GitHub {
    pub(super) async fn default_branch(
        &self,
        repository: &RepositoryRef,
    ) -> Result<String, ProviderError> {
        let url = self.url(&format!("repos/{}", repository.full_name()))?;
        let found: RepositoryResponse = http::get_one(self.client(), url, &self.headers()?).await?;
        Ok(found.default_branch)
    }

    /// `repos/{repo}/{prefix}/{name}`, the name's slashes kept as separators.
    fn branch_url(
        &self,
        repository: &RepositoryRef,
        prefix: &str,
        name: &BranchName,
    ) -> Result<Url, ProviderError> {
        let mut url = self.url(&format!("repos/{}/{prefix}", repository.full_name()))?;
        url.path_segments_mut()
            .map_err(|()| ProviderError::InvalidResponse)?
            .extend(name.as_str().split('/'));
        Ok(url)
    }
}

pub(super) fn branch(item: BranchResponse, default: &str) -> Branch {
    Branch {
        is_default: item.name == default,
        name: item.name,
        is_protected: item.protected,
        sha: item.commit.sha,
    }
}

impl BranchProvider for GitHub {
    async fn branch(
        &self,
        repository: &RepositoryRef,
        name: &BranchName,
    ) -> Result<Branch, ProviderError> {
        let headers = self.headers()?;
        let url = self.branch_url(repository, "branches", name)?;
        let found: BranchResponse = http::get_one(self.client(), url, &headers).await?;
        let mut found = branch(found, &self.default_branch(repository).await?);
        // Rulesets can forbid deletion without the branch counting as protected.
        let url = self.branch_url(repository, "rules/branches", name)?;
        let rules: Vec<Rule> = http::get_all_pages(self.client(), url, &headers).await?;
        found.is_protected |= rules.iter().any(|rule| rule.kind == "deletion");
        Ok(found)
    }

    async fn remove_branch(
        &self,
        repository: &RepositoryRef,
        name: &BranchName,
    ) -> Result<(), ProviderError> {
        let url = self.branch_url(repository, "git/refs/heads", name)?;
        http_write::delete(self.client(), url, &self.headers()?).await
    }
}

#[cfg(test)]
#[path = "github_branches_tests.rs"]
mod tests;
