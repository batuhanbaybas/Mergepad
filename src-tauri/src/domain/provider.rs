use std::future::Future;

use super::error::ProviderError;
use super::repository::Repository;

/// Port implemented by each Git hosting adapter.
pub trait RepositoryProvider {
    /// Returns every repository the account can access, or an error;
    /// never a silently partial list.
    fn list_repositories(
        &self,
    ) -> impl Future<Output = Result<Vec<Repository>, ProviderError>> + Send;
}
