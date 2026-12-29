use serde::Deserialize;

use super::gitlab::GitLab;
use super::gitlab_notes::{Note, translate};
use super::{http, time};
use crate::domain::activity::{
    Activity, ActivityKind, ActivitySource, Collected, Head, Tips, mentions,
};
use crate::domain::error::ProviderError;
use crate::domain::pull_request::RepositoryRef;

#[derive(Deserialize)]
pub(super) struct User {
    pub username: String,
    pub name: Option<String>,
}

#[derive(Deserialize)]
struct MergeRequest {
    iid: u64,
    title: String,
    author: User,
    description: Option<String>,
    created_at: String,
    sha: Option<String>,
    merged_at: Option<String>,
    merged_by: Option<User>,
    closed_at: Option<String>,
    closed_by: Option<User>,
}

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

fn state_changes(context: &Context, request: &MergeRequest) -> Vec<Activity> {
    let number = context.number;
    let mut found = Vec::new();
    let author = &request.author.username;
    let opened = format!("opened:{number}");
    found.extend(context.activity(opened, ActivityKind::Opened, author, &request.created_at));
    if mentions(
        request.description.as_deref().unwrap_or_default(),
        context.me,
    ) {
        let id = format!("mention:merge:{number}");
        let kind = ActivityKind::Mentioned;
        found.extend(context.activity(id, kind, author, &request.created_at));
    }
    let ends = [
        (&request.merged_at, &request.merged_by, ActivityKind::Merged),
        (&request.closed_at, &request.closed_by, ActivityKind::Closed),
    ];
    for (at, who, kind) in ends {
        if let Some(at) = at {
            let actor = who.as_ref().map_or("", |u| &u.username);
            let id = format!("{kind:?}:{number}:{at}");
            found.extend(context.activity(id, kind, actor, at));
        }
    }
    found
}

impl ActivitySource for GitLab {
    async fn collect(
        &self,
        repository: &RepositoryRef,
        since: u64,
        tips: Option<&Tips>,
    ) -> Result<Collected, ProviderError> {
        let project = format!("api/v4/projects/{}", repository.id());
        let headers = self.headers()?;
        let client = self.client();
        let me: User = http::get_one(client, self.url("api/v4/user")?, &headers).await?;

        let path = format!("{project}/merge_requests?state=opened&per_page=100");
        let open: Vec<MergeRequest> =
            http::get_all_pages(client, self.url(&path)?, &headers).await?;
        let stamp = time::format(since);
        let path = format!("{project}/merge_requests?updated_after={stamp}&per_page=100");
        let changed: Vec<MergeRequest> =
            http::get_all_pages(client, self.url(&path)?, &headers).await?;

        let mut activities = Vec::new();
        for request in changed {
            let context = Context {
                me: &me.username,
                number: request.iid,
                title: &request.title,
            };
            activities.extend(state_changes(&context, &request));
            let path = format!(
                "{project}/merge_requests/{}/notes?sort=asc&per_page=100",
                request.iid
            );
            let notes: Vec<Note> = http::get_all_pages(client, self.url(&path)?, &headers).await?;
            activities.extend(translate(&context, notes));
        }
        let name = me.name.as_deref().unwrap_or(&me.username);
        let (tips, pushed) = self.pushes(repository, name, tips).await?;
        activities.extend(pushed);
        Ok(Collected {
            activities,
            tips,
            heads: open
                .into_iter()
                .filter_map(|r| {
                    let head = Head {
                        mine: r.author.username.eq_ignore_ascii_case(&me.username),
                        title: r.title,
                        sha: r.sha?,
                    };
                    Some((r.iid, head))
                })
                .collect(),
        })
    }
}
