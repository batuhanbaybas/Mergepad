use std::future::Future;

use super::error::ProviderError;
use super::line_comment::CommentBody;
use super::pull_request::RepositoryRef;

/// The conversation a line comment belongs to.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Thread {
    pub id: String,
    /// What a reply is addressed to.
    pub root: String,
    /// `None` when the conversation cannot be resolved.
    pub resolved: Option<bool>,
}

/// A thread or comment id from the UI; it ends up in request paths.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ThreadId(String);

impl ThreadId {
    pub fn new(value: &str) -> Result<Self, ProviderError> {
        let safe = |b: u8| b.is_ascii_alphanumeric() || b"_-=".contains(&b);
        let ok = !value.is_empty() && value.len() <= 128 && value.bytes().all(safe);
        ok.then(|| Self(value.to_owned()))
            .ok_or(ProviderError::Rejected)
    }

    pub fn as_str(&self) -> &str {
        &self.0
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Review {
    /// The text is optional.
    Approve(Option<CommentBody>),
    RequestChanges(CommentBody),
    Comment(CommentBody),
}

/// Writes of a pull request review. Each publishes at once and is never retried.
pub trait ReviewProvider {
    fn reply(
        &self,
        repository: &RepositoryRef,
        number: u64,
        root: &ThreadId,
        body: &CommentBody,
    ) -> impl Future<Output = Result<(), ProviderError>> + Send;

    fn set_resolved(
        &self,
        repository: &RepositoryRef,
        number: u64,
        thread: &ThreadId,
        resolved: bool,
    ) -> impl Future<Output = Result<(), ProviderError>> + Send;

    /// A comment on the pull request as a whole.
    fn comment(
        &self,
        repository: &RepositoryRef,
        number: u64,
        body: &CommentBody,
    ) -> impl Future<Output = Result<(), ProviderError>> + Send;

    /// `head` is the revision the reviewer saw.
    fn submit(
        &self,
        repository: &RepositoryRef,
        number: u64,
        head: &str,
        review: &Review,
    ) -> impl Future<Output = Result<(), ProviderError>> + Send;
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_paths_out_of_thread_ids() {
        assert!(ThreadId::new("PRRT_kwDO-a1=").is_ok());
        assert!(ThreadId::new("../merge").is_err());
    }
}
