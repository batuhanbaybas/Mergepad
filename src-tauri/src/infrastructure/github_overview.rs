use std::collections::{HashMap, HashSet};

use serde::Deserialize;

use super::github::GitHub;
use super::github_activity::Login;
use super::http;
use crate::domain::error::ProviderError;
use crate::domain::overview::{OPEN_PAGES, OWN_CHECKED, Overview, OverviewSource, Reason, Waiting};
use crate::domain::pull_request::RepositoryRef;

#[derive(Deserialize)]
struct OpenPull {
    number: u64,
    title: String,
    user: Option<Login>,
    updated_at: String,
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
            let reason = if pull.requested_reviewers.iter().any(is_me) {
                Reason::ReviewRequested
            } else if pull.user.as_ref().is_some_and(is_me) {
                own += 1;
                if own > OWN_CHECKED {
                    found.unchecked += 1;
                    continue;
                }
                let path = format!("{repo}/pulls/{}/reviews?per_page=100", pull.number);
                let reviews: Vec<Review> =
                    http::get_all_pages(client, self.url(&path)?, &headers).await?;
                if !blocked(reviews, &pull.requested_reviewers) {
                    continue;
                }
                Reason::ChangesRequested
            } else {
                continue;
            };
            found.waiting.push(Waiting {
                number: pull.number,
                title: pull.title,
                author: pull.user.map(|u| u.login).unwrap_or_default(),
                updated_at: pull.updated_at,
                reason,
            });
        }
        Ok(found)
    }
}

#[cfg(test)]
#[path = "github_overview_tests.rs"]
mod tests;
