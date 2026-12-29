use std::future::Future;

use super::error::ProviderError;
use super::line_comment::DiffRefs;
use super::pull_request::{PullRequest, RepositoryRef};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum FileStatus {
    Added,
    Removed,
    Renamed,
    Modified,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ChangedFile {
    pub path: String,
    pub previous_path: Option<String>,
    pub status: FileStatus,
    pub additions: u64,
    pub deletions: u64,
    /// Unified diff; absent for binary or very large files.
    pub patch: Option<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Verdict {
    Approved,
    ChangesRequested,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Comment {
    pub author: String,
    pub avatar_url: Option<String>,
    pub body: String,
    pub created_at: String,
    /// Set for comments on the diff.
    pub path: Option<String>,
    pub line: Option<u64>,
    pub verdict: Option<Verdict>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PullState {
    Open,
    Merged,
    Closed,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PullRequestDetail {
    pub summary: PullRequest,
    pub state: PullState,
    pub description: String,
    pub files: Vec<ChangedFile>,
    pub comments: Vec<Comment>,
    /// Absent while the provider is still preparing the diff.
    pub diff_refs: Option<DiffRefs>,
}

pub trait PullRequestDetailProvider {
    fn detail(
        &self,
        repository: &RepositoryRef,
        number: u64,
    ) -> impl Future<Output = Result<PullRequestDetail, ProviderError>> + Send;
}
