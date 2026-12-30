use std::future::Future;

use super::branch::Branch;
use super::error::ProviderError;
use super::page::{Page, PageNumber};
use super::pull_request::RepositoryRef;
use super::pull_request_detail::ChangedFile;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Commit {
    pub sha: String,
    pub title: String,
    pub author: String,
    pub avatar_url: Option<String>,
    pub committed_at: String,
    pub url: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum EventKind {
    Push,
    Branch,
    Tag,
    PullRequest,
    Review,
    Comment,
    Issue,
    Release,
    Other,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Event {
    pub id: String,
    pub actor: String,
    pub kind: EventKind,
    /// What happened, without the actor: "pushed to main".
    pub summary: String,
    pub created_at: String,
    pub target: Option<EventTarget>,
}

/// Where an event can be followed inside the app.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum EventTarget {
    Branch(String),
    PullRequest(u64),
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CommitDetail {
    pub message: String,
    pub author: String,
    pub avatar_url: Option<String>,
    pub committed_at: String,
    pub files: Vec<ChangedFile>,
}

/// A validated commit id; it ends up in request paths.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CommitId(String);

impl CommitId {
    pub fn new(value: &str) -> Result<Self, ProviderError> {
        let ok = (7..=64).contains(&value.len()) && value.bytes().all(|b| b.is_ascii_hexdigit());
        ok.then(|| Self(value.to_owned()))
            .ok_or(ProviderError::InvalidResponse)
    }

    pub fn as_str(&self) -> &str {
        &self.0
    }
}

/// Repository history, one page at a time.
pub trait HistoryProvider {
    /// Commits of `branch`, or of the default branch, newest first.
    fn commits(
        &self,
        repository: &RepositoryRef,
        branch: Option<&str>,
        page: PageNumber,
    ) -> impl Future<Output = Result<Page<Commit>, ProviderError>> + Send;
    fn branches(
        &self,
        repository: &RepositoryRef,
        page: PageNumber,
    ) -> impl Future<Output = Result<Page<Branch>, ProviderError>> + Send;
    fn events(
        &self,
        repository: &RepositoryRef,
        page: PageNumber,
    ) -> impl Future<Output = Result<Page<Event>, ProviderError>> + Send;
    fn commit(
        &self,
        repository: &RepositoryRef,
        id: &CommitId,
    ) -> impl Future<Output = Result<CommitDetail, ProviderError>> + Send;
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_only_hex_commit_ids() {
        assert!(CommitId::new("a1b2c3d4").is_ok());
        assert!(CommitId::new("../../user").is_err());
    }
}
