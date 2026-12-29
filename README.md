# Tauri + React + Typescript

This template should help get you started developing with Tauri, React and Typescript in Vite.

## Recommended IDE Setup

- [VS Code](https://code.visualstudio.com/) + [Tauri](https://marketplace.visualstudio.com/items?itemName=tauri-apps.tauri-vscode) + [rust-analyzer](https://marketplace.visualstudio.com/items?itemName=rust-lang.rust-analyzer)

## Configuration

Copy `.env.example` to `.env` and set the OAuth client IDs:

- `GITHUB_CLIENT_ID`: create an OAuth App at
  <https://github.com/settings/applications/new> and check **Enable Device Flow**.
- `GITLAB_CLIENT_ID`: create an application at
  <https://gitlab.com/-/user_settings/applications> with **Confidential** off and
  scope `read_api`. Set `GITLAB_BASE_URL` for a self-hosted instance.

Client IDs are public and are embedded at compile time. Each user signs in from
the app, and their token is stored in the OS keychain. `.env` is git-ignored.

## Development

```bash
yarn tauri dev
```

```bash
yarn test
```
