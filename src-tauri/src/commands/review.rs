//! IPC writes of a review. Each runs only on a button press; all take
//! `{ provider, repositoryId, fullName, number }`.
use tauri::State;

use super::auth::AuthState;
use super::error::CommandError;
use super::provider::ProviderDto;
use super::session::provider_config;
use crate::domain::line_comment::CommentBody;
use crate::domain::pull_request::RepositoryRef;
use crate::domain::repository::ProviderKind;
use crate::domain::review::{Review, ReviewProvider, ThreadId};
use crate::infrastructure::{github::GitHub, gitlab::GitLab};

/// Runs one `ReviewProvider` call on the signed-in provider.
macro_rules! on_provider {
    ($provider:expr, $state:expr, |$api:ident| $call:expr) => {{
        let kind = ProviderKind::from($provider);
        let config = provider_config(kind, &$state).await?;
        match kind {
            ProviderKind::GitHub => {
                let $api = GitHub::new(config)?;
                $call.await?
            }
            ProviderKind::GitLab | ProviderKind::GitLabServer => {
                let $api = GitLab::new(config)?;
                $call.await?
            }
        }
    }};
}

#[tauri::command]
pub async fn reply_to_thread(
    provider: ProviderDto,
    repository_id: String,
    full_name: String,
    number: u64,
    root: String,
    body: String,
    state: State<'_, AuthState>,
) -> Result<(), CommandError> {
    let repository = RepositoryRef::new(&repository_id, &full_name)?;
    let (root, body) = (ThreadId::new(&root)?, CommentBody::new(&body)?);
    on_provider!(provider, state, |api| api.reply(
        &repository,
        number,
        &root,
        &body
    ));
    Ok(())
}

#[tauri::command]
pub async fn set_thread_resolved(
    provider: ProviderDto,
    repository_id: String,
    full_name: String,
    number: u64,
    thread: String,
    resolved: bool,
    state: State<'_, AuthState>,
) -> Result<(), CommandError> {
    let repository = RepositoryRef::new(&repository_id, &full_name)?;
    let thread = ThreadId::new(&thread)?;
    on_provider!(provider, state, |api| api.set_resolved(
        &repository,
        number,
        &thread,
        resolved
    ));
    Ok(())
}

#[tauri::command]
pub async fn add_comment(
    provider: ProviderDto,
    repository_id: String,
    full_name: String,
    number: u64,
    body: String,
    state: State<'_, AuthState>,
) -> Result<(), CommandError> {
    let repository = RepositoryRef::new(&repository_id, &full_name)?;
    let body = CommentBody::new(&body)?;
    on_provider!(provider, state, |api| api.comment(
        &repository,
        number,
        &body
    ));
    Ok(())
}

#[tauri::command]
#[allow(clippy::too_many_arguments)] // The IPC contract, one per field.
pub async fn submit_review(
    provider: ProviderDto,
    repository_id: String,
    full_name: String,
    number: u64,
    head: String,
    verdict: String,
    body: String,
    state: State<'_, AuthState>,
) -> Result<(), CommandError> {
    let repository = RepositoryRef::new(&repository_id, &full_name)?;
    let review = match verdict.as_str() {
        "approve" if body.trim().is_empty() => Review::Approve(None),
        "approve" => Review::Approve(Some(CommentBody::new(&body)?)),
        "requestChanges" => Review::RequestChanges(CommentBody::new(&body)?),
        _ => Review::Comment(CommentBody::new(&body)?),
    };
    on_provider!(provider, state, |api| api.submit(
        &repository,
        number,
        &head,
        &review
    ));
    Ok(())
}
