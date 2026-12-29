//! Commits reaching any branch, with or without a pull request.
use serde::Deserialize;

use super::github::GitHub;
use super::{http, time};
use crate::domain::activity::{Activity, ActivityKind, Tips};
use crate::domain::error::ProviderError;
use crate::domain::pull_request::RepositoryRef;

#[derive(Deserialize)]
struct Branch {
    name: String,
    commit: Tip,
}

#[derive(Deserialize)]
struct Tip {
    sha: String,
}

#[derive(Deserialize)]
struct Commit {
    commit: Message,
    /// `null` when the email matches no account.
    author: Option<Account>,
}

#[derive(Deserialize)]
struct Message {
    message: String,
    author: Signature,
}

#[derive(Deserialize)]
struct Signature {
    name: String,
}

#[derive(Deserialize)]
struct Account {
    login: String,
}

impl GitHub {
    /// The tip of every branch, and a push for each one that differs from
    /// `known`. Nothing is news on the first look, when `known` is `None`.
    pub(super) async fn pushes(
        &self,
        repository: &RepositoryRef,
        me: &str,
        known: Option<&Tips>,
    ) -> Result<(Tips, Vec<Activity>), ProviderError> {
        let repo = format!("repos/{}", repository.full_name());
        let headers = self.headers()?;
        let path = format!("{repo}/branches?per_page=100");
        let branches: Vec<Branch> =
            http::get_all_pages(self.client(), self.url(&path)?, &headers).await?;

        let mut pushed = Vec::new();
        let mut tips = Tips::new();
        for Branch { name, commit } in branches {
            let sha = commit.sha;
            if known.is_some_and(|k| k.get(&name) != Some(&sha)) {
                let url = self.url(&format!("{repo}/commits/{sha}"))?;
                let found: Commit = http::get_one(self.client(), url, &headers).await?;
                let actor = match found.author {
                    Some(account) => account.login,
                    None => found.commit.author.name,
                };
                pushed.push(Activity {
                    id: format!("push:{name}:{sha}"),
                    kind: ActivityKind::Pushed,
                    number: 0,
                    title: first_line(&found.commit.message),
                    own: actor.eq_ignore_ascii_case(me),
                    actor,
                    at: time::unix_now(),
                    branch: Some(name.clone()),
                });
            }
            tips.insert(name, sha);
        }
        Ok((tips, pushed))
    }
}

fn first_line(message: &str) -> String {
    message.lines().next().unwrap_or_default().to_owned()
}
