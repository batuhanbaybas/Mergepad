/// Embeds the public OAuth settings from `.env` so packaged builds have them.
/// Only these names are ever copied; secrets are never embedded.
const PUBLIC: [&str; 3] = [
    "OAUTH_GITHUB_CLIENT_ID",
    "OAUTH_GITLAB_CLIENT_ID",
    "GITLAB_BASE_URL",
];

fn main() {
    println!("cargo:rerun-if-changed=../.env");
    if let Ok(entries) = dotenvy::from_path_iter("../.env") {
        for (name, value) in entries.flatten() {
            if PUBLIC.contains(&name.as_str()) && !value.trim().is_empty() {
                println!("cargo:rustc-env={name}={}", value.trim());
            }
        }
    }
    tauri_build::build()
}
