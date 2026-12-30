<img src="public/icon.svg" alt="" width="96">

# Mergepad

A desktop app for following and handling GitHub pull requests and GitLab merge
requests, so that review requests and important updates do not get missed.
Built with Tauri 2, Rust, React and TypeScript.

**Website:** <https://mergepad-app.netlify.app>

> Early development, version 0.7.0. Mergepad changes something on GitHub or GitLab (comments,
> review verdicts, merging, closing, deleting a branch) only when you press the
> button for it.

## Install

Packages are built for **Apple Silicon Macs** only.

```sh
brew install --cask batuhanbaybas/tap/mergepad
```

Or download the `.dmg` from the
[latest release](https://github.com/batuhanbaybas/Mergepad/releases/latest) and
drag **mergepad** into **Applications**.

Mergepad is not signed with an Apple Developer certificate or notarized, so macOS
blocks it or says it is damaged. After installing, run this once:

```sh
xattr -dr com.apple.quarantine /Applications/mergepad.app
```

It removes the "downloaded from the internet" mark from this app only, which
skips Apple's check for it. Run it only for a copy from the links above.

## Features

### Repositories

- Sign in with GitHub or GitLab (OAuth device flow); no password enters the app
- Add your company's own GitLab in **Settings** and use it next to gitlab.com
  (GitLab 17.9 or newer is recommended)
- Work on one repository at a time: search them all, jump between recent ones,
  and reopen the last one on launch

### Review

- Read the description, changed files with diffs, and comments
- Browse diffs in a read-only editor view: folder tree, file filter, unified or
  side by side, changed words highlighted, `J`/`K` to move between files
- Comment on lines of a pull request or commit diff
- Requests waiting for your review are marked in the list, as are your own
- Reply to comments, resolve conversations, approve or request changes
  (GitLab has no "request changes" here)
- See which files have comments, list them all, and step through them with
  `N`/`P`

### Merging and branches

- See checks and whether a request can be merged
- Merge (merge commit, squash, or rebase on GitHub) or close it
- Delete branches, including the one just merged; protected and default
  branches cannot be deleted

### History

- Recent commits with their diffs, branches and repository activity
- Long lists are fetched from the provider one page at a time
- Commits and requests can be grouped by author (within the loaded page)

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
every 20 seconds (less often the more repositories you watch) and when you
return to its window.

- **It has to be running.** Closing the window stops the checks.
- Watching a repository starts from that moment. After a restart, the app
  catches up from its last successful check.
- Several pushes to a branch between two checks are reported as one.
- A review requested from a team you belong to is not matched.
- A mention added by editing an old comment can be missed.
- Development builds on macOS may not show desktop notifications; the list and
  the badge in the app work regardless.

Not there yet: running in the background with the window closed, editing or
deleting comments.

## Building from source

### Requirements

- [Node.js](https://nodejs.org) 22 or newer and [Yarn](https://yarnpkg.com)
- [Rust](https://rustup.rs) (stable)
- The [Tauri system dependencies](https://tauri.app/start/prerequisites/) for
  your platform

### Setup

```bash
yarn install
cp .env.example .env
```

Then set the OAuth client IDs in `.env`. You only need the provider you use.

| Variable           | Where to get it                                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `OAUTH_GITHUB_CLIENT_ID` | [New OAuth App](https://github.com/settings/applications/new): check **Enable Device Flow**, callback URL `http://localhost`   |
| `OAUTH_GITLAB_CLIENT_ID` | [Applications](https://gitlab.com/-/user_settings/applications): **Confidential** off, **Device authorization grant** on, scope `api`, redirect `http://localhost` |
| `GITLAB_BASE_URL`  | Only for self-hosted GitLab; defaults to `https://gitlab.com`                                                                  |

A company GitLab needs no variables: create an application there (same settings)
and enter the address and Application ID in **Settings → Accounts**.
`GITLAB_BASE_URL` instead replaces gitlab.com altogether.

No client secret is needed. `.env` is git-ignored; client IDs are public and are
embedded into the app at compile time.

### Development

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
| `yarn tauri icon src-tauri/app-icon.svg` | Regenerate the app icons |

The icon command also writes iOS and Android sizes, which this desktop app does
not use. The app's version is set only in `package.json`: the sidebar and the packaged
app both read it.

### Releases

Pushing a `v<version>` tag that matches `package.json` starts
`.github/workflows/release.yml`, which builds the Apple Silicon package into a
draft release. The workflow reads the repository variables
`OAUTH_GITHUB_CLIENT_ID` and `OAUTH_GITLAB_CLIENT_ID`. The Homebrew cask in
[homebrew-tap](https://github.com/batuhanbaybas/homebrew-tap) is updated by hand.

## Security

- Tokens are stored in the OS credential store (Keychain on macOS) and are only
  handled by the Rust side.
- GitHub requires the `repo` scope to list private repositories. Mergepad writes only what
  you ask it to. GitLab needs the `api` scope for the same reason.
- Pull request content is treated as untrusted: raw HTML is not rendered and
  remote images are not loaded automatically.
- Notifications and watch settings are kept in a local file in the app's data
  folder. It holds repository names and the titles of activity, no tokens.

On macOS, development builds are unsigned, so Keychain may ask for your password
again after the Rust code is rebuilt.

## Project layout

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

Engineering rules are in [AGENTS.md](AGENTS.md).
