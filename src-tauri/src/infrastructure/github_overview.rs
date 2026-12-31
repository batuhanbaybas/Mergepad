use std::collections::{HashMap, HashSet};

use serde::Deserialize;

use super::github::GitHub;
use super::github_activity::Login;
use super::http;
use crate::domain::error::ProviderError;
use crate::domain::overview::{
    OPEN_PAGES, OWN_CHECKED, OpenRequest, Other, Overview, OverviewSource, Reason, Waiting,
};
use crate::domain::pull_request::RepositoryRef;

#[derive(Deserialize)]
struct Author {
    login: String,
    avatar_url: Option<String>,
}

#[derive(Deserialize)]
struct Branch {
    #[serde(rename = "ref")]
    name: String,
}

#[derive(Deserialize)]
struct OpenPull {
    number: u64,
    title: String,
    /// `null` for deleted accounts.
    user: Option<Author>,
    updated_at: String,
    head: Branch,
    base: Branch,
    #[serde(default)]
    draft: bool,
    #[serde(default)]
    requested_reviewers: Vec<Login>,
}

#[derive(Deserialize)]
struct Review {
    user: Option<Login>,
    state: String,
}

/// Whether someone's latest verdict still asks for changes. Whoever was asked
/// to look again no longer counts.
fn blocked(reviews: Vec<Review>, asked_again: &[Login]) -> bool {
    let again: HashSet<&str> = asked_again.iter().map(|u| u.login.as_str()).collect();
    let mut verdicts = HashMap::new();
    // Oldest first; a plain comment changes no verdict.
    for review in reviews {
        let Some(user) = review.user else { continue };
        if matches!(
            review.state.as_str(),
            "APPROVED" | "CHANGES_REQUESTED" | "DISMISSED"
        ) {
            verdicts.insert(user.login, review.state);
        }
    }
    verdicts
        .iter()
        .any(|(who, state)| state == "CHANGES_REQUESTED" && !again.contains(who.as_str()))
}

impl OverviewSource for GitHub {
    async fn overview(&self, repository: &RepositoryRef) -> Result<Overview, ProviderError> {
        let repo = format!("repos/{}", repository.full_name());
        let headers = self.headers()?;
        let client = self.client();
        let me: Login = http::get_one(client, self.url("user")?, &headers).await?;
        let path = format!("{repo}/pulls?state=open&sort=updated&direction=desc&per_page=100");
        let (open, more): (Vec<OpenPull>, bool) =
            http::get_pages(client, self.url(&path)?, &headers, OPEN_PAGES).await?;

        let mut found = Overview {
            open: open.len() as u64,
            more,
            ..Overview::default()
        };
        let is_me = |who: &Login| who.login.eq_ignore_ascii_case(&me.login);
        let mut own = 0;
        for pull in open {
            let mine = pull
                .user
                .as_ref()
                .is_some_and(|u| u.login.eq_ignore_ascii_case(&me.login));
            let reason = if pull.requested_reviewers.iter().any(is_me) {
                Some(Reason::ReviewRequested)
            } else if mine && own < OWN_CHECKED {
                own += 1;
                let path = format!("{repo}/pulls/{}/reviews?per_page=100", pull.number);
                let reviews: Vec<Review> =
                    http::get_all_pages(client, self.url(&path)?, &headers).await?;
                blocked(reviews, &pull.requested_reviewers).then_some(Reason::ChangesRequested)
            } else {
                found.unchecked += u64::from(mine);
                None
            };
            let (author, avatar_url) = pull
                .user
                .map_or_else(|| ("ghost".to_owned(), None), |u| (u.login, u.avatar_url));
            let request = OpenRequest {
                number: pull.number,
                title: pull.title,
                author,
                avatar_url,
                updated_at: pull.updated_at,
                source_branch: pull.head.name,
                target_branch: pull.base.name,
                is_draft: pull.draft,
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
#[path = "github_overview_tests.rs"]
mod tests;
