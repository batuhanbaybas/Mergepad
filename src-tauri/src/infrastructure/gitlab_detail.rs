use serde::Deserialize;

use super::gitlab::GitLab;
use super::gitlab_pulls::{MergeRequestResponse, User};
use super::http;
use crate::domain::error::ProviderError;
use crate::domain::line_comment::DiffRefs;
use crate::domain::pull_request::RepositoryRef;
use crate::domain::pull_request_detail::{
    ChangedFile, Comment, FileStatus, PullRequestDetail, PullRequestDetailProvider, PullState,
};

#[derive(Deserialize)]
struct DetailResponse {
    #[serde(flatten)]
    summary: MergeRequestResponse,
    description: Option<String>,
    diff_refs: Option<RefsResponse>,
    state: Option<String>,
}

#[derive(Deserialize)]
struct RefsResponse {
    base_sha: String,
    start_sha: String,
    head_sha: String,
}

#[derive(Deserialize)]
pub(super) struct DiffResponse {
    old_path: String,
    new_path: String,
    new_file: bool,
    deleted_file: bool,
    renamed_file: bool,
    diff: String,
}

#[derive(Deserialize)]
struct Position {
    new_path: Option<String>,
    new_line: Option<u64>,
    old_line: Option<u64>,
}

#[derive(Deserialize)]
struct NoteResponse {
    author: User,
    body: String,
    created_at: String,
    /// Automatic activity such as "added 1 commit".
    system: bool,
    position: Option<Position>,
}

pub(super) fn file(item: DiffResponse) -> ChangedFile {
    let count = |sign: char| item.diff.lines().filter(|l| l.starts_with(sign)).count() as u64;
    let (additions, deletions) = (count('+'), count('-'));
    let status = if item.new_file {
        FileStatus::Added
    } else if item.deleted_file {
        FileStatus::Removed
    } else if item.renamed_file {
        FileStatus::Renamed
    } else {
        FileStatus::Modified
    };
    ChangedFile {
        path: item.new_path,
        previous_path: item.renamed_file.then_some(item.old_path),
        status,
        additions,
        deletions,
        patch: (!item.diff.is_empty()).then_some(item.diff),
    }
}

fn comment(note: NoteResponse) -> Comment {
    let (path, line) = note
        .position
        .map_or((None, None), |p| (p.new_path, p.new_line.or(p.old_line)));
    Comment {
        author: note.author.username,
        avatar_url: note.author.avatar_url,
        body: note.body,
        created_at: note.created_at,
        path,
        line,
        verdict: None,
    }
}

impl PullRequestDetailProvider for GitLab {
    async fn detail(
        &self,
        repository: &RepositoryRef,
        number: u64,
    ) -> Result<PullRequestDetail, ProviderError> {
        let base = format!(
            "api/v4/projects/{}/merge_requests/{number}",
            repository.id()
        );
        let headers = self.headers()?;
        let client = self.client();
        let found: DetailResponse = http::get_one(client, self.url(&base)?, &headers).await?;
        let diffs: Vec<DiffResponse> = http::get_all_pages(
            client,
            self.url(&format!("{base}/diffs?per_page=100"))?,
            &headers,
        )
        .await?;
        let notes: Vec<NoteResponse> = http::get_all_pages(
            client,
            self.url(&format!("{base}/notes?sort=asc&per_page=100"))?,
            &headers,
        )
        .await?;
        let state = match found.state.as_deref() {
            Some("merged") => PullState::Merged,
            Some("closed") => PullState::Closed,
            _ => PullState::Open,
        };
        Ok(PullRequestDetail {
            state,
            diff_refs: found.diff_refs.map(|r| DiffRefs {
                base: r.base_sha,
                start: r.start_sha,
                head: r.head_sha,
            }),
            summary: found.summary.into(),
            description: found.description.unwrap_or_default(),
            files: diffs.into_iter().map(file).collect(),
            comments: notes
                .into_iter()
                .filter(|n| !n.system)
                .map(comment)
                .collect(),
        })
    }
}

#[cfg(test)]
#[path = "gitlab_detail_tests.rs"]
mod tests;
