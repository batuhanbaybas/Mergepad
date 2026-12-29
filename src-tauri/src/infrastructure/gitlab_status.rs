use serde::Deserialize;

use super::gitlab::GitLab;
use super::http;
use crate::domain::error::ProviderError;
use crate::domain::merge_status::{
    Check, CheckState, MergeStatus, MergeStatusProvider, Mergeability,
};
use crate::domain::pull_request::RepositoryRef;

#[derive(Deserialize)]
struct MergeRequest {
    detailed_merge_status: Option<String>,
}

#[derive(Deserialize)]
struct Status {
    name: String,
    status: String,
    description: Option<String>,
    #[serde(default)]
    allow_failure: bool,
}

fn mergeability(status: Option<&str>) -> Mergeability {
    match status {
        Some("mergeable") => Mergeability::Ready,
        Some("conflict" | "broken_status") => Mergeability::Conflicts,
        Some("need_rebase") => Mergeability::Behind,
        Some("draft_status") => Mergeability::Draft,
        Some("checking" | "unchecked" | "preparing") | None => Mergeability::Checking,
        _ => Mergeability::Blocked,
    }
}

fn check(item: Status) -> Check {
    let state = match item.status.as_str() {
        "success" => CheckState::Success,
        "failed" if !item.allow_failure => CheckState::Failure,
        "created" | "pending" | "running" => CheckState::Pending,
        _ => CheckState::Neutral,
    };
    Check {
        name: item.name,
        state,
        detail: item.description.unwrap_or_default(),
    }
}

impl MergeStatusProvider for GitLab {
    async fn merge_status(
        &self,
        repository: &RepositoryRef,
        number: u64,
        head: &str,
    ) -> Result<MergeStatus, ProviderError> {
        if head.is_empty() || !head.bytes().all(|b| b.is_ascii_hexdigit()) {
            return Err(ProviderError::Rejected);
        }
        let project = format!("api/v4/projects/{}", repository.id());
        let headers = self.headers()?;
        let url = self.url(&format!("{project}/merge_requests/{number}"))?;
        let found: MergeRequest = http::get_one(self.client(), url, &headers).await?;
        let path = format!("{project}/repository/commits/{head}/statuses?per_page=100");
        let statuses: Vec<Status> =
            http::get_all_pages(self.client(), self.url(&path)?, &headers).await?;
        Ok(MergeStatus {
            mergeability: mergeability(found.detailed_merge_status.as_deref()),
            checks: statuses.into_iter().map(check).collect(),
        })
    }
}
