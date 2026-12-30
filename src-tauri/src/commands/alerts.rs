//! IPC: `get_alert_settings`, `set_alert_settings { settings }` and
//! `send_test_notification`.
use tauri::{AppHandle, State};
use tauri_plugin_notification::NotificationExt;

use super::error::CommandError;
use crate::domain::alerts::AlertSettings;
use crate::domain::error::ProviderError;
use crate::infrastructure::alert_store::AlertStore;

#[tauri::command]
pub fn get_alert_settings(store: State<'_, AlertStore>) -> AlertSettings {
    store.get()
}

#[tauri::command]
pub fn set_alert_settings(
    settings: AlertSettings,
    store: State<'_, AlertStore>,
) -> Result<(), CommandError> {
    Ok(store.set(settings)?)
}

/// Sent even when alerts are off or quiet: the user asked for it just now.
#[tauri::command]
pub fn send_test_notification(app: AppHandle) -> Result<(), CommandError> {
    app.notification()
        .builder()
        .title("Mergepad")
        .body("Test notification: alerts reach you.")
        .show()
        .map_err(|_| ProviderError::Unavailable.into())
}
