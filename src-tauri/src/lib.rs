mod application;
mod commands;
mod domain;
mod infrastructure;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    infrastructure::config::load_env_file();
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(commands::auth::AuthState::default())
        .invoke_handler(tauri::generate_handler![
            commands::auth::auth_status,
            commands::auth::start_sign_in,
            commands::auth::poll_sign_in,
            commands::auth::sign_out,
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
            commands::merge::merge_pull_request,
            commands::merge_status::get_merge_status,
            commands::merge::close_pull_request,
            commands::history::list_commits,
            commands::history::get_commit,
            commands::history::list_branches,
            commands::history::list_events
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
