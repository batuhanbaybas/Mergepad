//! Commits reaching any branch, with or without a merge request.
use serde::Deserialize;

use super::gitlab::GitLab;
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
    id: String,
    title: String,
    author_name: String,
}

impl GitLab {
    /// Commits carry a display name, so `my_name` is one, not a username.
    pub(super) async fn pushes(
        &self,
        repository: &RepositoryRef,
        my_name: &str,
        known: Option<&Tips>,
    ) -> Result<(Tips, Vec<Activity>), ProviderError> {
        let id = repository.id();
        let path = format!("api/v4/projects/{id}/repository/branches?per_page=100");
        let branches: Vec<Branch> =
            http::get_all_pages(self.client(), self.url(&path)?, &self.headers()?).await?;

        let mut pushed = Vec::new();
        let mut tips = Tips::new();
        for Branch { name, commit } in branches {
            if known.is_some_and(|k| k.get(&name) != Some(&commit.id)) {
                pushed.push(Activity {
                    id: format!("push:{name}:{}", commit.id),
                    kind: ActivityKind::Pushed,
                    number: 0,
                    title: commit.title,
                    own: commit.author_name.eq_ignore_ascii_case(my_name),
                    actor: commit.author_name,
                    at: time::unix_now(),
                    branch: Some(name.clone()),
                });
            }
            tips.insert(name, commit.id);
        }
        Ok((tips, pushed))
    }
}
