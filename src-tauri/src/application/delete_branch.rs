use crate::domain::branch::{BranchName, BranchProvider};
use crate::domain::error::ProviderError;
use crate::domain::pull_request::RepositoryRef;

/// Deletes a branch after asking the provider again about it: what the screen
/// showed may be out of date. Protected and default branches are never
/// deleted, nor is one that got commits the user has not seen.
pub async fn delete_branch<P: BranchProvider + Sync>(
    provider: &P,
    repository: &RepositoryRef,
    name: &BranchName,
    seen_sha: &str,
) -> Result<(), ProviderError> {
    let branch = provider.branch(repository, name).await?;
    if branch.is_protected || branch.is_default {
        return Err(ProviderError::ProtectedBranch);
    }
    if branch.sha != seen_sha {
        return Err(ProviderError::BranchMoved);
    }
    provider.remove_branch(repository, name).await
}

#[cfg(test)]
#[path = "delete_branch_tests.rs"]
mod tests;
