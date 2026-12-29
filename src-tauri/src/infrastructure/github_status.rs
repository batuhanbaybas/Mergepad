use serde::Deserialize;

use super::github::GitHub;
use super::http;
use crate::domain::error::ProviderError;
use crate::domain::merge_status::{
    Check, CheckState, MergeStatus, MergeStatusProvider, Mergeability,
};
use crate::domain::pull_request::RepositoryRef;

#[derive(Deserialize)]
struct PullResponse {
    mergeable_state: Option<String>,
}

#[derive(Deserialize)]
struct RunsResponse {
    check_runs: Vec<Run>,
}

#[derive(Deserialize)]
struct Run {
    name: String,
    status: String,
    conclusion: Option<String>,
    output: Option<Output>,
}

#[derive(Deserialize)]
struct Output {
    title: Option<String>,
}

/// The older kind of check, still used by many services.
#[derive(Deserialize)]
struct StatusesResponse {
    statuses: Vec<Status>,
}

#[derive(Deserialize)]
struct Status {
    context: String,
    state: String,
    description: Option<String>,
}

fn mergeability(state: Option<&str>) -> Mergeability {
    match state {
        // "unstable": only checks nothing requires are failing.
        Some("clean" | "unstable" | "has_hooks") => Mergeability::Ready,
        Some("dirty") => Mergeability::Conflicts,
        Some("blocked") => Mergeability::Blocked,
        Some("behind") => Mergeability::Behind,
        Some("draft") => Mergeability::Draft,
        _ => Mergeability::Checking,
    }
}

fn run(run: Run) -> Check {
    let state = match run.conclusion.as_deref() {
        _ if run.status != "completed" => CheckState::Pending,
        Some("success") => CheckState::Success,
        Some("neutral" | "skipped") => CheckState::Neutral,
        _ => CheckState::Failure,
    };
    Check {
        name: run.name,
        state,
        detail: run.output.and_then(|o| o.title).unwrap_or_default(),
    }
}

fn status(status: Status) -> Check {
    Check {
        state: match status.state.as_str() {
            "success" => CheckState::Success,
            "pending" => CheckState::Pending,
            _ => CheckState::Failure,
        },
        name: status.context,
        detail: status.description.unwrap_or_default(),
    }
}

impl MergeStatusProvider for GitHub {
    async fn merge_status(
        &self,
        repository: &RepositoryRef,
        number: u64,
        head: &str,
    ) -> Result<MergeStatus, ProviderError> {
        if head.is_empty() || !head.bytes().all(|b| b.is_ascii_hexdigit()) {
            return Err(ProviderError::Rejected);
        }
        let repo = format!("repos/{}", repository.full_name());
        let headers = self.headers()?;
        let client = self.client();
        let url = self.url(&format!("{repo}/pulls/{number}"))?;
        let pull: PullResponse = http::get_one(client, url, &headers).await?;
        let url = self.url(&format!("{repo}/commits/{head}/check-runs?per_page=100"))?;
        let runs: RunsResponse = http::get_one(client, url, &headers).await?;
        let url = self.url(&format!("{repo}/commits/{head}/status?per_page=100"))?;
        let older: StatusesResponse = http::get_one(client, url, &headers).await?;
        let checks = runs.check_runs.into_iter().map(run);
        Ok(MergeStatus {
            mergeability: mergeability(pull.mergeable_state.as_deref()),
            checks: checks
                .chain(older.statuses.into_iter().map(status))
                .collect(),
        })
    }
}

#[cfg(test)]
#[path = "github_status_tests.rs"]
mod tests;
