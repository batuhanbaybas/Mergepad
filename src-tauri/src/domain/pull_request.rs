use std::future::Future;

use super::error::ProviderError;
use super::page::{Page, PageNumber};

/// Open pull request (GitHub) or merge request (GitLab).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PullRequest {
    pub number: u64,
    pub title: String,
    pub url: String,
    pub author: String,
    pub is_draft: bool,
    /// RFC 3339, as reported by the provider.
    pub updated_at: String,
    pub source_branch: String,
    pub target_branch: String,
    pub reviewers: Vec<String>,
}

/// Identifies a repository. Built only from validated input, because both
/// parts end up in request paths.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct RepositoryRef {
    id: String,
    full_name: String,
}

impl RepositoryRef {
    pub fn new(id: &str, full_name: &str) -> Result<Self, ProviderError> {
        let id_ok = !id.is_empty() && id.bytes().all(|byte| byte.is_ascii_digit());
        let name_ok = full_name.split('/').count() >= 2
            && full_name.split('/').all(|segment| {
                !matches!(segment, "" | "." | "..")
                    && segment
                        .bytes()
                        .all(|byte| byte.is_ascii_alphanumeric() || b"-_.".contains(&byte))
            });
        if id_ok && name_ok {
            Ok(Self {
                id: id.to_owned(),
                full_name: full_name.to_owned(),
            })
        } else {
            Err(ProviderError::InvalidResponse)
        }
    }

    pub fn id(&self) -> &str {
        &self.id
    }

    pub fn full_name(&self) -> &str {
        &self.full_name
    }
}

pub trait PullRequestProvider {
    /// Open requests of the repository, newest first.
    fn list_open(
        &self,
        repository: &RepositoryRef,
        page: PageNumber,
    ) -> impl Future<Output = Result<Page<PullRequest>, ProviderError>> + Send;
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_path_traversal() {
        assert!(RepositoryRef::new("1", "acme/..").is_err());
        assert!(RepositoryRef::new("1", "acme/a?b").is_err());
        assert!(RepositoryRef::new("1/../2", "acme/api").is_err());
        assert!(RepositoryRef::new("1", "group/sub/api").is_ok());
    }
}
