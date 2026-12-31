mod application;
mod commands;
mod domain;
mod infrastructure;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    infrastructure::config::load_env_file();
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_notification::init())
        .manage(commands::auth::AuthState::default())
        .manage(infrastructure::alert_store::AlertStore::default())
        .setup(|app| {
            #[cfg(target_os = "macos")]
            infrastructure::app_nap::prevent();
            let folder = app.path().app_data_dir()?;
            app.state::<commands::auth::AuthState>()
                .servers
                .load(folder.join("gitlab-server.json"));
            app.state::<infrastructure::alert_store::AlertStore>()
                .load(folder.join("alerts.json"));
            let inbox = commands::inbox_state::InboxState::new(folder.join("inbox.json"));
            app.manage(inbox);
            commands::inbox_sync::start(app.handle().clone());
            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::Focused(true) = event {
                commands::inbox_sync::refresh(window.app_handle());
            }
        })
        .invoke_handler(tauri::generate_handler![
            commands::auth::auth_status,
            commands::auth::start_sign_in,
            commands::auth::poll_sign_in,
            commands::auth::sign_out,
            commands::account::get_account,
            commands::alerts::get_alert_settings,
            commands::alerts::set_alert_settings,
            commands::alerts::send_test_notification,
            commands::server::get_gitlab_server,
            commands::server::set_gitlab_server,
            commands::repositories::list_repositories,
            commands::pull_requests::list_pull_requests,
            commands::pull_request_detail::get_pull_request,
            commands::comments::list_line_comments,
            commands::comments::add_line_comment,
            commands::review::reply_to_thread,
            commands::review::set_thread_resolved,
            commands::review::add_comment,
            commands::review::submit_review,
            commands::branches::delete_branch,
            commands::overview::get_repository_overview,
            commands::inbox::get_inbox,
            commands::inbox::set_watch,
            commands::inbox::mark_read,
            commands::inbox::delete_notifications,
            commands::inbox::check_now,
            commands::merge::merge_pull_request,
            commands::merge_status::get_merge_status,
            commands::merge::close_pull_request,
            commands::history::list_commits,
            commands::history::get_branch,
            commands::history::get_commit,
            commands::history::list_branches,
            commands::history::list_events
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
