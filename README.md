<div align="center">

<img src="public/icon.svg" alt="Mergepad logo" width="96">

# Mergepad

**Don't miss a review request.**

GitHub pull requests and GitLab merge requests in one macOS app:<br>
get told what needs you, then review it without leaving.

[![Latest release](https://img.shields.io/github/v/release/batuhanbaybas/Mergepad?label=release)](https://github.com/batuhanbaybas/Mergepad/releases/latest)
![Platform](https://img.shields.io/badge/platform-macOS%20(Apple%20Silicon)-lightgrey)
![Built with Tauri 2](https://img.shields.io/badge/built%20with-Tauri%202-24C8DB)

[Website](https://mergepad-app.netlify.app) ·
[Download](https://github.com/batuhanbaybas/Mergepad/releases/latest) ·
[Features](#features) ·
[Build from source](#development)

<br>

<img src="docs/images/pull-requests.jpg" alt="Open pull requests, with those waiting for your review marked" width="860">

<sub>Screens are shown with sample data.</sub>

</div>

## Why Mergepad

Review requests get buried in email and browser tabs. Mergepad keeps what
happened in the repositories you choose in one list, shows what waits for you
across all of them on one screen, and lets you act on it in the same window.

- **No Mergepad server.** The app talks to GitHub and GitLab directly.
- **You stay in control.** Nothing is commented, approved, merged or deleted
  unless you press the button for it.
- **Secrets stay on your Mac.** Tokens are kept in the macOS Keychain.

> [!NOTE]
> Mergepad is in early development (version 0.8.5).

## Contents

- [Installation](#installation)
- [Features](#features)
- [How notifications work](#how-notifications-work)
- [Security and privacy](#security-and-privacy)
- [Development](#development)
- [Architecture](#architecture)
- [Contributing](#contributing)

## Installation

Mergepad is a macOS app, packaged for **Apple Silicon Macs**.

**With Homebrew**

```sh
brew install --cask batuhanbaybas/tap/mergepad
```

**Manually:** download the `.dmg` from the
[latest release](https://github.com/batuhanbaybas/Mergepad/releases/latest) and
drag **mergepad** into **Applications**.

### First launch

Mergepad is not signed with an Apple Developer certificate or notarized, so macOS
blocks it or says it is damaged. After installing, run this once:

```sh
xattr -dr com.apple.quarantine /Applications/mergepad.app
```

> [!WARNING]
> This removes the "downloaded from the internet" mark from this app only, which
> skips Apple's check for it. Run it only for a copy from the links above.

Then open Mergepad and sign in with GitHub or GitLab.

## Features

<img src="docs/images/notifications.jpg" alt="Notifications for a review request, requested changes, a mention, an approval and a merge" width="860">

### Repositories

- Sign in with GitHub or GitLab through the OAuth device flow; no password enters
  the app
- Add your company's own GitLab in **Settings** and use it next to gitlab.com
  (GitLab 17.9 or newer is recommended)
- Work on one repository at a time: search them all, jump between recent ones,
  and reopen the last one on launch. Only Overview and Notifications span them

### Overview

<img src="docs/images/overview.jpg" alt="Overview of three repositories: two reviews to do and one request with changes requested" width="860">

- See every repository you watch or opened lately on one screen: reviews asked of
  you, your requests with changes requested, unread mentions, every other
  open request and the open counts
- Each row names the repository, the author and the source and target branches;
  filter the list by what waits for you
- Click through to the request or the repository; each one says how fresh it is
- Read when you open the screen, at most every five minutes, or on **Refresh**.
  Mentions need notifications on; on GitHub, requests made to a team are not
  counted

### Code review

- Read the description, changed files with diffs, and comments
- Browse diffs in a read-only editor view: folder tree, file filter, unified or
  side by side, changed words highlighted, `J`/`K` to move between files
- Comment on lines of a pull request or commit diff
- See which requests are waiting for your review and which are yours
- Reply to comments, resolve conversations, approve or request changes
  (GitLab has no "request changes" here)
- See which files have comments, list them all, and step through them with
  `N`/`P`

### Merging and branches

- See checks and whether a request can be merged
- Merge (merge commit, squash, or rebase on GitHub) or close it
- Delete branches, including the one just merged; protected and default branches
  cannot be deleted

### History

- Recent commits with their diffs, branches and repository activity
- Long lists are fetched from the provider one page at a time
- Group commits and requests by author (within the loaded page)

### Notifications

- Choose which repositories notify you, and about what: review requests,
  mentions, assignments, requested changes, approvals, comments, new, merged and
  closed requests, new commits, and pushes to any branch
- Your own actions are left out unless you turn them on for a repository
- Unread count in the sidebar, desktop notifications, and a list where you can
  mark them read or select and delete them
- A card inside the app when something new arrives
- Turn desktop notifications off, send a test, or set quiet hours

### Appearance

- System, light or dark theme
- Choose how lists and diffs open

## How notifications work

There is no server: the app itself asks GitHub and GitLab what changed, about
every 20 seconds (less often the more repositories you watch) and when you return
to its window. Watching a repository starts from that moment, and after a restart
the app catches up from its last successful check.

### Current limitations

- **The app has to be running.** Closing the window stops the checks; running in
  the background is not supported yet.
- Several pushes to a branch between two checks are reported as one.
- A review requested from a team you belong to is not matched.
- A mention added by editing an old comment can be missed.
- Development builds on macOS may not show desktop notifications; the list and the
  badge in the app work regardless.
- Comments cannot be edited or deleted from the app yet.

## Security and privacy

| Topic              | What Mergepad does                                                                                                                            |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| **Tokens**         | Stored in the macOS Keychain and handled only by the Rust side.                                                                               |
| **Permissions**    | GitHub needs the `repo` scope to list private repositories, GitLab the `api` scope. Mergepad writes only what you ask it to.                   |
| **Untrusted text** | Pull request content is treated as untrusted: raw HTML is not rendered and remote images are not loaded automatically.                         |
| **Local data**     | Notifications and watch settings are kept in a local file in the app's data folder. It holds repository names and activity titles, no tokens. |

Development builds are unsigned, so Keychain may ask for your password again
after the Rust code is rebuilt.

## Development

### Prerequisites

- [Node.js](https://nodejs.org) 22 or newer and [Yarn](https://yarnpkg.com)
- [Rust](https://rustup.rs) (stable)
- Xcode Command Line Tools (see the
  [Tauri prerequisites](https://tauri.app/start/prerequisites/))

### Setup

```bash
yarn install
cp .env.example .env
```

Set the OAuth client IDs in `.env`. You only need the provider you use.

| Variable                 | Where to get it                                                                                                                                                  |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `OAUTH_GITHUB_CLIENT_ID` | [New OAuth App](https://github.com/settings/applications/new): check **Enable Device Flow**, callback URL `http://localhost`                                       |
| `OAUTH_GITLAB_CLIENT_ID` | [Applications](https://gitlab.com/-/user_settings/applications): **Confidential** off, **Device authorization grant** on, scope `api`, redirect `http://localhost` |
| `GITLAB_BASE_URL`        | Only for self-hosted GitLab; defaults to `https://gitlab.com`                                                                                                     |

No client secret is needed. `.env` is git-ignored; client IDs are public and are
embedded into the app at compile time.

A company GitLab needs no variables: create an application there with the same
settings and enter its address and Application ID in **Settings → Accounts**.
`GITLAB_BASE_URL` instead replaces gitlab.com altogether.

### Run

```bash
yarn tauri dev
```

Restart the command after changing `.env`. Opening `http://localhost:1420` in a
browser shows the interface only; signing in and loading data need the desktop
app.

### Commands

| Command                                      | Purpose                  |
| -------------------------------------------- | ------------------------ |
| `yarn test`                                  | Frontend tests           |
| `npx tsc --noEmit`                           | Type check               |
| `cd src-tauri && cargo test`                 | Rust tests               |
| `cd src-tauri && cargo clippy --all-targets` | Rust lints               |
| `yarn tauri build`                           | Packaged app             |
| `yarn tauri icon src-tauri/app-icon.svg`     | Regenerate the app icons |

The icon command also writes iOS and Android sizes, which this desktop app does
not use. The app's version is set only in `package.json`: the sidebar and the
packaged app both read it.

### Releases

Pushing a `v<version>` tag that matches `package.json` starts
[`release.yml`](.github/workflows/release.yml), which builds the Apple Silicon
package into a draft release, to be published by hand. The workflow reads the
repository variables `OAUTH_GITHUB_CLIENT_ID` and `OAUTH_GITLAB_CLIENT_ID`. The
Homebrew cask in
[homebrew-tap](https://github.com/batuhanbaybas/homebrew-tap) is updated by hand.

## Architecture

The desktop shell is **Tauri 2**, the backend **Rust**, and the interface
**React + TypeScript** (Vite, TanStack Router, shadcn/ui, Tailwind CSS). Business
logic is kept apart from the UI, Tauri APIs, providers and storage.

```
src/
  app/              routes and page composition
  features/         auth, repositories, pull-requests, history, notifications
  components/ui/    shared UI (shadcn/ui)
  shared/           formatting, errors, pagination
  infrastructure/   Tauri bridge
src-tauri/src/
  domain/           entities and ports
  application/      use cases
  infrastructure/   GitHub, GitLab, OAuth, keychain, inbox file
  commands/         IPC handlers
```

## Contributing

Bug reports and suggestions are welcome in
[GitHub Issues](https://github.com/batuhanbaybas/Mergepad/issues). Before sending
a change, read the engineering rules in [AGENTS.md](AGENTS.md) and make sure the
tests and lints above pass.
