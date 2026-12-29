//! IPC: `get_inbox`, `set_watch { repository, kinds, includeOwn }`,
//! `mark_read { ids }` (all when null), `delete_notifications { ids }`,
//! `check_now`.
use serde::Serialize;
use tauri::{AppHandle, State};

use super::error::CommandError;
use super::inbox_state::InboxState;
use super::inbox_sync;
use crate::domain::activity::ActivityKind;
use crate::domain::inbox::{Entry, Inbox, Watch};
use crate::domain::pull_request::RepositoryRef;
use crate::domain::repository::Repository;
use crate::infrastructure::time;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WatchDto {
    repository: Repository,
    kinds: Vec<ActivityKind>,
    include_own: bool,
    checked_at: Option<u64>,
    error: Option<String>,
}

#[derive(Serialize)]
pub struct EntryDto {
    id: String,
    #[serde(flatten)]
    entry: Entry,
}

#[derive(Serialize)]
pub struct InboxDto {
    watches: Vec<WatchDto>,
    entries: Vec<EntryDto>,
}

impl From<Inbox> for InboxDto {
    fn from(inbox: Inbox) -> Self {
        let entries = inbox
            .visible()
            .map(|entry| EntryDto {
                id: entry.id(),
                entry: entry.clone(),
            })
            .collect();
        let watches = inbox
            .watches
            .into_iter()
            .map(|w| WatchDto {
                repository: w.repository,
                kinds: w.kinds,
                include_own: w.include_own,
                checked_at: w.checked_at,
                error: w.error,
            })
            .collect();
        Self { watches, entries }
    }
}

#[tauri::command]
pub async fn get_inbox(state: State<'_, InboxState>) -> Result<InboxDto, CommandError> {
    Ok(state.read().await?.into())
}

/// `kinds: null` stops watching; what was already received stays until read.
#[tauri::command]
pub async fn set_watch(
    repository: Repository,
    kinds: Option<Vec<ActivityKind>>,
    include_own: bool,
    state: State<'_, InboxState>,
) -> Result<(), CommandError> {
    RepositoryRef::new(&repository.id, &repository.full_name)?;
    let key = Watch::key(&repository);
    state
        .change(|inbox| match kinds {
            None => inbox.watches.retain(|w| Watch::key(&w.repository) != key),
            Some(kinds) => match inbox.watch(&key) {
                Some(watch) => {
                    watch.kinds = kinds;
                    watch.include_own = include_own;
                }
                None => inbox.watches.push(Watch {
                    repository,
                    kinds,
                    started_at: time::unix_now(),
                    checked_at: None,
                    error: None,
                    heads: Default::default(),
                    tips: None,
                    include_own,
                }),
            },
        })
        .await?;
    Ok(())
}

#[tauri::command]
pub async fn mark_read(
    ids: Option<Vec<String>>,
    state: State<'_, InboxState>,
) -> Result<(), CommandError> {
    state
        .change(|inbox| {
            for entry in &mut inbox.entries {
                if ids
                    .as_ref()
                    .is_none_or(|wanted| wanted.contains(&entry.id()))
                {
                    entry.read = true;
                }
            }
        })
        .await?;
    Ok(())
}

#[tauri::command]
pub async fn delete_notifications(
    ids: Vec<String>,
    state: State<'_, InboxState>,
) -> Result<(), CommandError> {
    state.change(|inbox| inbox.delete(&ids)).await?;
    Ok(())
}

#[tauri::command]
pub async fn check_now(app: AppHandle) -> Result<(), CommandError> {
    inbox_sync::run(&app).await?;
    Ok(())
}
