use std::collections::BTreeMap;
use std::future::Future;

use serde::{Deserialize, Serialize};

use super::error::ProviderError;
use super::pull_request::RepositoryRef;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum ActivityKind {
    Opened,
    ReviewRequested,
    Mentioned,
    Assigned,
    ChangesRequested,
    Approved,
    Commented,
    NewCommits,
    /// Commits on a branch, pull request or not.
    Pushed,
    Merged,
    Closed,
}

/// Something that happened on a pull request.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Activity {
    /// Stable within its repository, so reading it twice stores it once.
    pub id: String,
    pub kind: ActivityKind,
    pub number: u64,
    pub title: String,
    pub actor: String,
    /// Unix seconds.
    pub at: u64,
    /// Done by the signed-in user.
    #[serde(default)]
    pub own: bool,
    /// Set for a push, which has no pull request (`number` is 0).
    #[serde(default)]
    pub branch: Option<String>,
}

/// Latest commit of each branch.
pub type Tips = BTreeMap<String, String>;

/// Where an open pull request stands.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Head {
    pub sha: String,
    pub title: String,
    /// Opened by the signed-in user, whose own pushes are not news.
    pub mine: bool,
}

pub type Heads = BTreeMap<u64, Head>;

#[derive(Debug, Default)]
pub struct Collected {
    pub activities: Vec<Activity>,
    pub heads: Heads,
    pub tips: Tips,
}

pub trait ActivitySource {
    /// Everything on requests updated at or after `since` (Unix seconds), or
    /// an error: a partial answer would be taken for a complete one.
    fn collect(
        &self,
        repository: &RepositoryRef,
        since: u64,
        tips: Option<&Tips>,
    ) -> impl Future<Output = Result<Collected, ProviderError>> + Send;
}

/// `@login` as a whole word, ignoring case.
pub fn mentions(text: &str, login: &str) -> bool {
    let text = text.to_lowercase();
    let wanted = format!("@{}", login.to_lowercase());
    let part = |c: char| c.is_alphanumeric() || c == '-' || c == '_';
    text.match_indices(&wanted).any(|(at, _)| {
        !text[..at].chars().next_back().is_some_and(part)
            && !text[at + wanted.len()..].chars().next().is_some_and(part)
    })
}

#[cfg(test)]
mod tests {
    use super::mentions;

    #[test]
    fn matches_only_the_whole_login() {
        assert!(mentions("hey @Kim, look", "kim"));
        assert!(!mentions("@kimberly", "kim"));
        assert!(!mentions("mail@kim.dev", "kim"));
    }
}
