use serde::Deserialize;

use super::gitlab::GitLab;
use super::http;
use crate::domain::error::ProviderError;
use crate::domain::overview::{
    OPEN_PAGES, OWN_CHECKED, OpenRequest, Other, Overview, OverviewSource, Reason, Waiting,
};
use crate::domain::pull_request::RepositoryRef;

#[derive(Deserialize)]
struct User {
    username: String,
    avatar_url: Option<String>,
}

#[derive(Deserialize)]
struct MergeRequest {
    iid: u64,
    title: String,
    author: User,
    updated_at: String,
    #[serde(default)]
    draft: bool,
    source_branch: String,
    target_branch: String,
    #[serde(default)]
    reviewers: Vec<User>,
}

/// The review state is only here; the list's reviewers carry the account's.
#[derive(Deserialize)]
struct Reviewer {
    user: User,
    state: String,
}

impl GitLab {
    /// `None` on servers too old to say.
    async fn reviewers(
        &self,
        project: &str,
        number: u64,
    ) -> Result<Option<Vec<Reviewer>>, ProviderError> {
        let path = format!("{project}/merge_requests/{number}/reviewers?per_page=100");
        match http::get_all_pages(self.client(), self.url(&path)?, &self.headers()?).await {
            Ok(found) => Ok(Some(found)),
            Err(ProviderError::NotFound) => Ok(None),
            Err(error) => Err(error),
        }
    }
}

impl OverviewSource for GitLab {
    async fn overview(&self, repository: &RepositoryRef) -> Result<Overview, ProviderError> {
        let project = format!("api/v4/projects/{}", repository.id());
        let headers = self.headers()?;
        let client = self.client();
        let me: User = http::get_one(client, self.url("api/v4/user")?, &headers).await?;
        let path = format!(
            "{project}/merge_requests?state=opened&order_by=updated_at&sort=desc&per_page=100"
        );
        let (open, more): (Vec<MergeRequest>, bool) =
            http::get_pages(client, self.url(&path)?, &headers, OPEN_PAGES).await?;

        let mut found = Overview {
            open: open.len() as u64,
            more,
            ..Overview::default()
        };
        let is_me = |who: &User| who.username.eq_ignore_ascii_case(&me.username);
        let mut own = 0;
        for merge in open {
            let mine = is_me(&merge.author);
            let reason = if merge.reviewers.iter().any(is_me) {
                // A reviewer stays listed after reviewing.
                let states = self.reviewers(&project, merge.iid).await?;
                let done = states.is_some_and(|all| {
                    all.iter().any(|r| {
                        is_me(&r.user)
                            && !matches!(r.state.as_str(), "unreviewed" | "review_started")
                    })
                });
                (!done).then_some(Reason::ReviewRequested)
            } else if mine && !merge.reviewers.is_empty() && own < OWN_CHECKED {
                own += 1;
                let states = self.reviewers(&project, merge.iid).await?;
                states
                    .is_some_and(|all| all.iter().any(|r| r.state == "requested_changes"))
                    .then_some(Reason::ChangesRequested)
            } else {
                found.unchecked += u64::from(mine && !merge.reviewers.is_empty());
                None
            };
            let request = OpenRequest {
                number: merge.iid,
                title: merge.title,
                author: merge.author.username,
                avatar_url: merge.author.avatar_url,
                updated_at: merge.updated_at,
                source_branch: merge.source_branch,
                target_branch: merge.target_branch,
                is_draft: merge.draft,
            };
            match reason {
                Some(reason) => found.waiting.push(Waiting { request, reason }),
                None => found.others.push(Other { request, mine }),
            }
        }
        Ok(found)
    }
}

#[cfg(test)]
#[path = "gitlab_overview_tests.rs"]
mod tests;
