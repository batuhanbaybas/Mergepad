# Mergepad

A desktop app for following GitHub pull requests and GitLab merge requests, so
that review requests do not get missed. Built with Tauri 2, Rust, React and
TypeScript.

> Early development. Mergepad publishes comments, replies and review verdicts,
> and only when you press the button for it. It never merges anything.

## Features

- Sign in with GitHub or GitLab (OAuth device flow); no password enters the app
- Browse and search your repositories, and jump back to recent ones
- Open the last repository automatically on launch
- List open pull/merge requests of one repository
- Read the description, changed files with diffs, and comments
- Browse diffs in a read-only editor view: folder tree, file filter, unified or
  side by side, changed words highlighted, `J`/`K` to move between files
- Comment on lines of a pull request or commit diff; comments appear on
  GitHub or GitLab
- Reply to comments, resolve conversations, approve or request changes
  (GitLab has no "request changes" here)
- See which files have comments, list them all, and step through them with
  `N`/`P`
- See recent commits with their diffs, branches and repository activity, all
  inside the app

Not there yet: notifications, background sync, editing or deleting comments, merging.

## Requirements

- [Node.js](https://nodejs.org) 22 or newer and [Yarn](https://yarnpkg.com)
- [Rust](https://rustup.rs) (stable)
- The [Tauri system dependencies](https://tauri.app/start/prerequisites/) for
  your platform

## Setup

```bash
yarn install
cp .env.example .env
```

Then set the OAuth client IDs in `.env`. You only need the provider you use.

| Variable           | Where to get it                                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `GITHUB_CLIENT_ID` | [New OAuth App](https://github.com/settings/applications/new): check **Enable Device Flow**, callback URL `http://localhost`   |
| `GITLAB_CLIENT_ID` | [Applications](https://gitlab.com/-/user_settings/applications): **Confidential** off, scope `api`, redirect `http://localhost` |
| `GITLAB_BASE_URL`  | Only for self-hosted GitLab; defaults to `https://gitlab.com`                                                                  |

No client secret is needed. `.env` is git-ignored; client IDs are public and are
embedded into the app at compile time.

## Development

```bash
yarn tauri dev
```

Restart the command after changing `.env`. Opening `http://localhost:1420` in a
browser shows the interface only; signing in and loading data need the desktop
app.

| Command                  | Purpose        |
| ------------------------ | -------------- |
| `yarn test`              | Frontend tests |
| `npx tsc --noEmit`       | Type check     |
| `cd src-tauri && cargo test` | Rust tests |
| `cd src-tauri && cargo clippy --all-targets` | Rust lints |
| `yarn tauri build`       | Packaged app   |

## Security

- Tokens are stored in the OS credential store (Keychain on macOS) and are only
  handled by the Rust side.
- GitHub requires the `repo` scope to list private repositories. Mergepad writes only what
  you submit. GitLab needs the `api` scope for the same reason.
- Pull request content is treated as untrusted: raw HTML is not rendered and
  remote images are not loaded automatically.

On macOS, development builds are unsigned, so Keychain may ask for your password
again after the Rust code is rebuilt.

## Project layout

```
src/
  app/              routes and page composition
  features/         auth, repositories, pull-requests, history
  components/ui/    shared UI (shadcn/ui)
  infrastructure/   Tauri bridge
src-tauri/src/
  domain/           entities and ports
  application/      use cases
  infrastructure/   GitHub, GitLab, OAuth, keychain
  commands/         IPC handlers
```

Engineering rules are in [AGENTS.md](AGENTS.md).
