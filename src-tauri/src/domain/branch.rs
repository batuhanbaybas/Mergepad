use std::future::Future;

use super::error::ProviderError;
use super::pull_request::RepositoryRef;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Branch {
    pub name: String,
    pub is_protected: bool,
    pub is_default: bool,
    /// Latest commit; enough to bring a deleted branch back.
    pub sha: String,
}

/// A branch name that is safe to put in a request path.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BranchName(String);

impl BranchName {
    pub fn new(value: &str) -> Result<Self, ProviderError> {
        let ok = value.len() <= 255
            && !value.chars().any(char::is_control)
            && value
                .split('/')
                .all(|part| !["", ".", ".."].contains(&part));
        ok.then(|| Self(value.to_owned()))
            .ok_or(ProviderError::Rejected)
    }

    pub fn as_str(&self) -> &str {
        &self.0
    }
}

pub trait BranchProvider {
    /// The branch as it is now, with every protection the provider reports.
    fn branch(
        &self,
        repository: &RepositoryRef,
        name: &BranchName,
    ) -> impl Future<Output = Result<Branch, ProviderError>> + Send;

    /// Sent once. Callers go through the `delete_branch` use case.
    fn remove_branch(
        &self,
        repository: &RepositoryRef,
        name: &BranchName,
    ) -> impl Future<Output = Result<(), ProviderError>> + Send;
}
