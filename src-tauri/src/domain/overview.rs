//! Where a repository stands for the signed-in user, right now.
use std::future::Future;

use serde::Serialize;

use super::error::ProviderError;
use super::pull_request::RepositoryRef;

/// Own requests whose reviews are looked up; each one is a further request.
pub const OWN_CHECKED: usize = 20;
/// Pages of 100 open requests read before the count is left as "or more".
pub const OPEN_PAGES: usize = 3;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Reason {
    ReviewRequested,
    ChangesRequested,
}

/// What is shown about an open request.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OpenRequest {
    pub number: u64,
    pub title: String,
    pub author: String,
    pub avatar_url: Option<String>,
    /// RFC 3339, as reported by the provider.
    pub updated_at: String,
    pub source_branch: String,
    pub target_branch: String,
    pub is_draft: bool,
}

/// An open request that waits for the user.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Waiting {
    #[serde(flatten)]
    pub request: OpenRequest,
    pub reason: Reason,
}

/// An open request that asks nothing of the user.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Other {
    #[serde(flatten)]
    pub request: OpenRequest,
    /// Opened by the user.
    pub mine: bool,
}

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Overview {
    pub open: u64,
    /// There are more open requests than were read.
    pub more: bool,
    pub waiting: Vec<Waiting>,
    /// Every open request that was read and is not in `waiting`.
    pub others: Vec<Other>,
    /// Own requests left unchecked because of `OWN_CHECKED`.
    pub unchecked: u64,
}

pub trait OverviewSource {
    fn overview(
        &self,
        repository: &RepositoryRef,
    ) -> impl Future<Output = Result<Overview, ProviderError>> + Send;
}
