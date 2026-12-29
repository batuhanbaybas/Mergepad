use std::future::Future;

use super::error::ProviderError;
use super::pull_request::RepositoryRef;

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
}

/// Repository history. Commits and events are the latest page only;
/// branches are complete.
pub trait HistoryProvider {
    fn commits(
        &self,
        repository: &RepositoryRef,
    ) -> impl Future<Output = Result<Vec<Commit>, ProviderError>> + Send;
    fn branches(
        &self,
        repository: &RepositoryRef,
    ) -> impl Future<Output = Result<Vec<Branch>, ProviderError>> + Send;
    fn events(
        &self,
        repository: &RepositoryRef,
    ) -> impl Future<Output = Result<Vec<Event>, ProviderError>> + Send;
}
