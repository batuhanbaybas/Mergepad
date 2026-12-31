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

/// An open request that waits for the user.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Waiting {
    pub number: u64,
    pub title: String,
    pub author: String,
    /// RFC 3339, as reported by the provider.
    pub updated_at: String,
    pub reason: Reason,
}

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Overview {
    pub open: u64,
    /// There are more open requests than were read.
    pub more: bool,
    pub waiting: Vec<Waiting>,
    /// Own requests left unchecked because of `OWN_CHECKED`.
    pub unchecked: u64,
}

pub trait OverviewSource {
    fn overview(
        &self,
        repository: &RepositoryRef,
    ) -> impl Future<Output = Result<Overview, ProviderError>> + Send;
}
