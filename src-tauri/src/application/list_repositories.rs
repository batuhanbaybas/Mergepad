use crate::domain::error::ProviderError;
use crate::domain::provider::RepositoryProvider;
use crate::domain::repository::Repository;

/// Lists accessible repositories ordered by name.
pub async fn list_repositories<P: RepositoryProvider>(
    provider: &P,
) -> Result<Vec<Repository>, ProviderError> {
    let mut repositories = provider.list_repositories().await?;
    repositories.sort_by_cached_key(|repository| repository.full_name.to_lowercase());
    Ok(repositories)
}
