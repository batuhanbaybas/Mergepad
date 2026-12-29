use std::future::Future;

use super::error::ProviderError;
use super::pull_request::RepositoryRef;
use super::pull_request_detail::ChangedFile;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Commit {
    pub sha: String,
    pub title: String,
    pub author: String,
    pub committed_at: String,
    pub url: String,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Branch {
    pub name: String,
    pub is_protected: bool,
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

/// Repository history. Commits and events are the latest page only;
/// branches are complete.
pub trait HistoryProvider {
    /// Latest commits of `branch`, or of the default branch.
    fn commits(
        &self,
        repository: &RepositoryRef,
        branch: Option<&str>,
    ) -> impl Future<Output = Result<Vec<Commit>, ProviderError>> + Send;
    fn branches(
        &self,
        repository: &RepositoryRef,
    ) -> impl Future<Output = Result<Vec<Branch>, ProviderError>> + Send;
    fn events(
        &self,
        repository: &RepositoryRef,
    ) -> impl Future<Output = Result<Vec<Event>, ProviderError>> + Send;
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
