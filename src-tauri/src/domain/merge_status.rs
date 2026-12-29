use std::future::Future;

use super::error::ProviderError;
use super::pull_request::RepositoryRef;

/// Whether the branch could be merged right now.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Mergeability {
    Ready,
    Conflicts,
    /// A rule is not met yet: a required review or check, for instance.
    Blocked,
    /// The base branch moved and has to be brought in first.
    Behind,
    Draft,
    /// The provider has not worked it out yet.
    Checking,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CheckState {
    Success,
    Failure,
    Pending,
    /// Skipped, or allowed to fail.
    Neutral,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Check {
    pub name: String,
    pub state: CheckState,
    pub detail: String,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct MergeStatus {
    pub mergeability: Mergeability,
    pub checks: Vec<Check>,
}

pub trait MergeStatusProvider {
    /// `head` is the revision whose checks are wanted.
    fn merge_status(
        &self,
        repository: &RepositoryRef,
        number: u64,
        head: &str,
    ) -> impl Future<Output = Result<MergeStatus, ProviderError>> + Send;
}
