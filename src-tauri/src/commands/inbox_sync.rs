//! Checks every watched repository, stores what is new and announces it.
//! Runs while the app is open; the checkpoint covers the time it was not.
use std::time::{Duration, Instant};

use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_notification::NotificationExt;

use super::auth::AuthState;
use super::inbox_state::InboxState;
use super::session::provider_config;
use crate::application::sync_inbox::{apply, since};
use crate::domain::activity::{ActivityKind, ActivitySource, Collected};
use crate::domain::error::ProviderError;
use crate::domain::inbox::{Entry, Watch};
use crate::domain::pull_request::RepositoryRef;
use crate::domain::repository::ProviderKind;
use crate::infrastructure::{alert_store::AlertStore, github::GitHub, gitlab::GitLab, time};

/// A check costs about six requests per repository and providers allow some
/// thousands an hour, so the pause grows with the number watched.
fn pause(watched: usize) -> Duration {
    Duration::from_secs((watched as u64 * 12).max(20))
}

/// Coming back to the app checks at once, unless one just ran.
const JUST_CHECKED: Duration = Duration::from_secs(10);

pub fn start(app: AppHandle) {
    tauri::async_runtime::spawn(async move {
        loop {
            // A storage failure shows up when the inbox is read.
            let _ = run(&app).await;
            let inbox = app.state::<InboxState>().read().await;
            let watched = inbox.map_or(0, |inbox| inbox.watches.len());
            tokio::time::sleep(pause(watched)).await;
        }
    });
}

/// For when the user looks at the app again.
pub fn refresh(app: &AppHandle) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        let state = app.state::<InboxState>();
        let last = *state.syncing.lock().await;
        if last.is_none_or(|at| at.elapsed() >= JUST_CHECKED) {
            let _ = run(&app).await;
        }
    });
}

async fn collect(app: &AppHandle, watch: &Watch) -> Result<Collected, ProviderError> {
    let repository = &watch.repository;
    let target = RepositoryRef::new(&repository.id, &repository.full_name)?;
    let config = provider_config(repository.provider, &app.state::<AuthState>()).await?;
    let from = since(watch);
    let tips = watch.tips.as_ref();
    match repository.provider {
        ProviderKind::GitHub => GitHub::new(config)?.collect(&target, from, tips).await,
        ProviderKind::GitLab | ProviderKind::GitLabServer => {
            GitLab::new(config)?.collect(&target, from, tips).await
        }
    }
}

pub async fn run(app: &AppHandle) -> Result<(), ProviderError> {
    let state = app.state::<InboxState>();
    // One check at a time: two would both announce the same events.
    let mut last_run = state.syncing.lock().await;
    let watches = state.read().await?.watches;
    let mut fresh = Vec::new();
    for watch in watches {
        let key = Watch::key(&watch.repository);
        let began = time::unix_now();
        let found = collect(app, &watch).await;
        // Saved per repository: one failing does not hold back the others.
        let new = state
            .change(|inbox| match found {
                Ok(found) => apply(inbox, &key, found, began),
                Err(error) => {
                    if let Some(watch) = inbox.watch(&key) {
                        watch.error = Some(describe(&error).to_owned());
                    }
                    Vec::new()
                }
            })
            .await?;
        // The screen reloads now rather than at its next poll.
        let _ = app.emit("inbox-changed", ());
        fresh.extend(new);
    }
    *last_run = Some(Instant::now());
    announce(app, &fresh);
    Ok(())
}

fn describe(error: &ProviderError) -> &'static str {
    match error {
        ProviderError::NotSignedIn | ProviderError::Unauthorized => "Sign in again.",
        ProviderError::RateLimited { .. } => "Rate limit reached; will retry.",
        ProviderError::Network => "Offline; will retry.",
        ProviderError::Forbidden => "No access to this repository.",
        _ => "Could not check; will retry.",
    }
}

fn line(entry: &Entry) -> String {
    let what = match entry.activity.kind {
        ActivityKind::Opened => "New pull request",
        ActivityKind::ReviewRequested => "Review requested",
        ActivityKind::Mentioned => "You were mentioned",
        ActivityKind::Assigned => "Assigned to you",
        ActivityKind::ChangesRequested => "Changes requested",
        ActivityKind::Approved => "Approved",
        ActivityKind::Commented => "New comment",
        ActivityKind::NewCommits => "New commits",
        ActivityKind::Pushed => "Push",
        ActivityKind::Merged => "Merged",
        ActivityKind::Closed => "Closed",
    };
    let activity = &entry.activity;
    match &activity.branch {
        Some(branch) => format!("{what} to {branch} · {}", activity.title),
        None => format!("{what} · #{} {}", activity.number, activity.title),
    }
}

/// A failed delivery loses nothing: the entry is already in the inbox.
fn announce(app: &AppHandle, fresh: &[Entry]) {
    if !app.state::<AlertStore>().get().allows(time::unix_now()) {
        return;
    }
    let show = |title: &str, body: String| {
        let _ = app.notification().builder().title(title).body(body).show();
    };
    if fresh.len() > 3 {
        show("Mergepad", format!("{} new notifications", fresh.len()));
        return;
    }
    for entry in fresh {
        show(&entry.repository.full_name, line(entry));
    }
}
