use std::future::Future;

use super::error::ProviderError;
use super::pull_request::RepositoryRef;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum MergeMethod {
    Merge,
    Squash,
    Rebase,
}

impl MergeMethod {
    pub fn parse(value: &str) -> Result<Self, ProviderError> {
        match value {
            "merge" => Ok(Self::Merge),
            "squash" => Ok(Self::Squash),
            "rebase" => Ok(Self::Rebase),
            _ => Err(ProviderError::Rejected),
        }
    }
}

/// Ends a pull request. Sent once, and only on an explicit user action.
pub trait MergeProvider {
    /// Refused by the provider if the branch is no longer at `head`, or its
    /// rules do not allow the merge yet.
    fn merge(
        &self,
        repository: &RepositoryRef,
        number: u64,
        head: &str,
        method: MergeMethod,
    ) -> impl Future<Output = Result<(), ProviderError>> + Send;

    fn close(
        &self,
        repository: &RepositoryRef,
        number: u64,
    ) -> impl Future<Output = Result<(), ProviderError>> + Send;
}
