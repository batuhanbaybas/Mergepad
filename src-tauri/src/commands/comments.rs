//! IPC: `list_line_comments` and `add_line_comment`; both take
//! `{ provider, repositoryId, fullName, target }`, adding also `anchor, body`.
use tauri::State;

use super::auth::AuthState;
use super::comments_dto::{AnchorDto, LineCommentDto, TargetDto};
use super::error::CommandError;
use super::provider::ProviderDto;
use super::session::provider_config;
use crate::domain::line_comment::{CommentBody, CommentTarget, LineCommentProvider};
use crate::domain::pull_request::RepositoryRef;
use crate::domain::repository::ProviderKind;
use crate::infrastructure::{github::GitHub, gitlab::GitLab};

#[tauri::command]
pub async fn list_line_comments(
    provider: ProviderDto,
    repository_id: String,
    full_name: String,
    target: TargetDto,
    state: State<'_, AuthState>,
) -> Result<Vec<LineCommentDto>, CommandError> {
    let repository = RepositoryRef::new(&repository_id, &full_name)?;
    let target = CommentTarget::try_from(target)?;
    let kind = ProviderKind::from(provider);
    let config = provider_config(kind, &state).await?;
    let found = match kind {
        ProviderKind::GitHub => {
            let api = GitHub::new(config)?;
            api.line_comments(&repository, &target).await?
        }
        ProviderKind::GitLab | ProviderKind::GitLabServer => {
            let api = GitLab::new(config)?;
            api.line_comments(&repository, &target).await?
        }
    };
    Ok(found.into_iter().map(LineCommentDto::from).collect())
}

/// Runs only when the user presses the post button.
#[tauri::command]
pub async fn add_line_comment(
    provider: ProviderDto,
    repository_id: String,
    full_name: String,
    target: TargetDto,
    anchor: AnchorDto,
    body: String,
    state: State<'_, AuthState>,
) -> Result<(), CommandError> {
    let repository = RepositoryRef::new(&repository_id, &full_name)?;
    let target = CommentTarget::try_from(target)?;
    let anchor = anchor.into();
    let body = CommentBody::new(&body)?;
    let kind = ProviderKind::from(provider);
    let config = provider_config(kind, &state).await?;
    match kind {
        ProviderKind::GitHub => {
            let api = GitHub::new(config)?;
            api.add_line_comment(&repository, &target, &anchor, &body)
                .await?
        }
        ProviderKind::GitLab | ProviderKind::GitLabServer => {
            let api = GitLab::new(config)?;
            api.add_line_comment(&repository, &target, &anchor, &body)
                .await?
        }
    }
    Ok(())
}
