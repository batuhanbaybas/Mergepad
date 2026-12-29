use std::collections::BTreeSet;

use serde::Deserialize;

use super::github::GitHub;
use super::github_timeline::{TimelineItem, mention, translate};
use super::{http, time};
use crate::domain::activity::{Activity, ActivityKind, ActivitySource, Collected, Head, Tips};
use crate::domain::error::ProviderError;
use crate::domain::pull_request::RepositoryRef;

#[derive(Deserialize)]
pub(super) struct Login {
    pub login: String,
}

/// An entry of the issues list; only pull requests carry `pull_request`.
#[derive(Deserialize)]
struct Issue {
    number: u64,
    title: String,
    user: Option<Login>,
    body: Option<String>,
    created_at: String,
    pull_request: Option<serde_json::Value>,
}

#[derive(Deserialize)]
struct OpenPull {
    number: u64,
    title: String,
    user: Option<Login>,
    head: Branch,
}

#[derive(Deserialize)]
struct Branch {
    sha: String,
}

/// A comment on a line of the diff; the timeline does not carry their text.
#[derive(Deserialize)]
struct LineNote {
    id: u64,
    user: Option<Login>,
    body: Option<String>,
    /// Not `created_at`: a review's comments are written long before it is sent.
    updated_at: String,
    pull_request_url: String,
}

/// The pull request being read, and who is reading.
pub(super) struct Context<'a> {
    pub me: &'a str,
    pub number: u64,
    pub title: &'a str,
}

impl Context<'_> {
    pub fn activity(
        &self,
        id: String,
        kind: ActivityKind,
        actor: &str,
        at: &str,
    ) -> Option<Activity> {
        Some(Activity {
            id,
            kind,
            number: self.number,
            title: self.title.to_owned(),
            actor: actor.to_owned(),
            at: time::parse(at).unwrap_or_default(),
            own: actor.eq_ignore_ascii_case(self.me),
            branch: None,
        })
    }
}

fn head(pull: OpenPull, me: &str) -> (u64, Head) {
    let author = pull.user.map(|u| u.login).unwrap_or_default();
    let head = Head {
        mine: author.eq_ignore_ascii_case(me),
        title: pull.title,
        sha: pull.head.sha,
    };
    (pull.number, head)
}

impl ActivitySource for GitHub {
    async fn collect(
        &self,
        repository: &RepositoryRef,
        since: u64,
        tips: Option<&Tips>,
    ) -> Result<Collected, ProviderError> {
        let repo = format!("repos/{}", repository.full_name());
        let headers = self.headers()?;
        let client = self.client();
        let me: Login = http::get_one(client, self.url("user")?, &headers).await?;

        let path = format!("{repo}/pulls?state=open&per_page=100");
        let open: Vec<OpenPull> = http::get_all_pages(client, self.url(&path)?, &headers).await?;
        let stamp = time::format(since);
        let path = format!("{repo}/issues?state=all&since={stamp}&per_page=100");
        let changed: Vec<Issue> = http::get_all_pages(client, self.url(&path)?, &headers).await?;

        let mut activities = Vec::new();
        let mut titles = Vec::new();
        for issue in changed.into_iter().filter(|i| i.pull_request.is_some()) {
            let context = Context {
                me: &me.login,
                number: issue.number,
                title: &issue.title,
            };
            let author = issue.user.as_ref().map_or("", |u| &u.login);
            let number = issue.number;
            if time::parse(&issue.created_at).is_some_and(|at| at >= since) {
                let at = &issue.created_at;
                let id = format!("opened:{number}");
                activities.extend(context.activity(id, ActivityKind::Opened, author, at));
                let text = issue.body.as_deref().unwrap_or_default();
                let id = format!("mention:pull:{number}");
                activities.extend(mention(&context, id, author, at, text));
            }
            let path = format!("{repo}/issues/{number}/timeline?per_page=100");
            let timeline: Vec<TimelineItem> =
                http::get_all_pages(client, self.url(&path)?, &headers).await?;
            activities.extend(translate(&context, timeline));
            titles.push((number, issue.title));
        }

        let path = format!("{repo}/pulls/comments?since={stamp}&per_page=100");
        let notes: Vec<LineNote> = http::get_all_pages(client, self.url(&path)?, &headers).await?;
        for note in notes {
            let number = note.pull_request_url.rsplit('/').next();
            let Some(number) = number.and_then(|n| n.parse().ok()) else {
                continue;
            };
            let title = titles.iter().find(|(n, _)| *n == number);
            let context = Context {
                me: &me.login,
                number,
                title: title.map_or("", |(_, t)| t),
            };
            let author = note.user.as_ref().map_or("", |u| &u.login);
            let text = note.body.as_deref().unwrap_or_default();
            let id = format!("mention:line:{}", note.id);
            activities.extend(mention(&context, id, author, &note.updated_at, text));
        }

        let (tips, pushed) = self.pushes(repository, &me.login, tips).await?;
        activities.extend(pushed);

        // A renumbered or repeated page must not repeat an event.
        let mut ids = BTreeSet::new();
        activities.retain(|a| ids.insert(a.id.clone()));
        Ok(Collected {
            activities,
            tips,
            heads: open.into_iter().map(|p| head(p, &me.login)).collect(),
        })
    }
}

#[cfg(test)]
#[path = "github_activity_tests.rs"]
mod tests;
