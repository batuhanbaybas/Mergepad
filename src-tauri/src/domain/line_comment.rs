use std::future::Future;

use super::error::ProviderError;
use super::history::CommitId;
use super::pull_request::RepositoryRef;
use super::review::Thread;

/// The revisions a diff was made from; a comment is anchored to them.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DiffRefs {
    pub base: String,
    pub start: String,
    pub head: String,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum CommentTarget {
    PullRequest {
        number: u64,
        /// What the reader saw; needed to add a comment.
        refs: Option<DiffRefs>,
    },
    Commit(CommitId),
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Side {
    Old,
    New,
}

/// A line of a diff. Unchanged lines have both numbers.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct LineAnchor {
    pub path: String,
    /// Differs from `path` for renamed files.
    pub old_path: String,
    pub old_line: Option<u64>,
    pub new_line: Option<u64>,
    /// Lines below the first hunk header of the file's diff.
    pub position: u64,
}

impl LineAnchor {
    /// The side and number naming this line; removed lines only have an old one.
    pub fn line(&self) -> Result<(Side, u64), ProviderError> {
        match (self.new_line, self.old_line) {
            (Some(line), _) => Ok((Side::New, line)),
            (None, Some(line)) => Ok((Side::Old, line)),
            (None, None) => Err(ProviderError::Rejected),
        }
    }
}

/// Non-empty text within the providers' size limit.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CommentBody(String);

impl CommentBody {
    pub fn new(value: &str) -> Result<Self, ProviderError> {
        let text = value.trim();
        let ok = !text.is_empty() && text.len() <= 65_536;
        ok.then(|| Self(text.to_owned()))
            .ok_or(ProviderError::Rejected)
    }

    pub fn as_str(&self) -> &str {
        &self.0
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct LineComment {
    pub author: String,
    pub avatar_url: Option<String>,
    pub body: String,
    pub created_at: String,
    pub path: String,
    pub side: Side,
    pub line: Option<u64>,
    /// Some providers only report the position in the diff.
    pub position: Option<u64>,
    /// Absent for commit comments, which are not threaded.
    pub thread: Option<Thread>,
}

pub trait LineCommentProvider {
    fn line_comments(
        &self,
        repository: &RepositoryRef,
        target: &CommentTarget,
    ) -> impl Future<Output = Result<Vec<LineComment>, ProviderError>> + Send;

    /// Publishes on the provider. Never retried: it could post twice.
    fn add_line_comment(
        &self,
        repository: &RepositoryRef,
        target: &CommentTarget,
        anchor: &LineAnchor,
        body: &CommentBody,
    ) -> impl Future<Output = Result<(), ProviderError>> + Send;
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_blank_comments() {
        assert!(CommentBody::new("  \n").is_err());
        assert_eq!(CommentBody::new(" ok ").unwrap().as_str(), "ok");
    }
}
