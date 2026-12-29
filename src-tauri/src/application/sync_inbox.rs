//! Turns what a provider reported into inbox entries and a new checkpoint.
use std::collections::HashSet;

use crate::domain::activity::{Activity, ActivityKind, Collected};
use crate::domain::inbox::{Entry, Inbox, Watch};

/// Re-read this much before the checkpoint: providers report some things late.
const OVERLAP_SECS: u64 = 10 * 60;
const KEPT_READ: usize = 500;

/// From when to ask the provider.
pub fn since(watch: &Watch) -> u64 {
    watch.checked_at.map_or(watch.started_at, |checked| {
        checked.saturating_sub(OVERLAP_SECS).max(watch.started_at)
    })
}

/// Records a successful check that began at `began`. Returns what is new and
/// of a kind the user wants to be told about.
pub fn apply(inbox: &mut Inbox, key: &str, found: Collected, began: u64) -> Vec<Entry> {
    let seen: HashSet<String> = inbox
        .entries
        .iter()
        .filter(|e| Watch::key(&e.repository) == key)
        .map(|e| e.activity.id.clone())
        .collect();
    let Some(watch) = inbox.watch(key) else {
        return Vec::new();
    };
    let floor = since(watch);
    let repository = watch.repository.clone();
    let kinds = watch.kinds.clone();
    let include_own = watch.include_own;

    let pushed = found.heads.iter().filter_map(|(number, head)| {
        let known = watch.heads.get(number)?;
        (known.sha != head.sha).then(|| Activity {
            id: format!("head:{number}:{}", head.sha),
            kind: ActivityKind::NewCommits,
            number: *number,
            title: head.title.clone(),
            actor: String::new(),
            at: began,
            own: head.mine,
            branch: None,
        })
    });
    let pushed: Vec<Activity> = pushed.collect();
    // A push to a pull request is already told as its new commits.
    let told: HashSet<String> = pushed
        .iter()
        .filter(|_| kinds.contains(&ActivityKind::NewCommits))
        .filter_map(|a| a.id.rsplit(':').next().map(str::to_owned))
        .collect();
    let again = |a: &Activity| {
        a.kind == ActivityKind::Pushed
            && a.id
                .rsplit(':')
                .next()
                .is_some_and(|sha| told.contains(sha))
    };
    let mut ids = seen;
    let fresh: Vec<Entry> = pushed
        .into_iter()
        .chain(found.activities)
        .filter(|a| include_own || !a.own)
        .filter(|a| !again(a) && a.at >= floor && ids.insert(a.id.clone()))
        .map(|activity| Entry {
            repository: repository.clone(),
            activity,
            read: false,
            deleted: false,
        })
        .collect();

    watch.heads = found.heads;
    watch.tips = Some(found.tips);
    watch.checked_at = Some(began);
    watch.error = None;
    inbox.entries.extend(fresh.iter().cloned());
    inbox
        .entries
        .sort_by_key(|e| std::cmp::Reverse(e.activity.at));
    trim(inbox);
    fresh
        .into_iter()
        .filter(|e| kinds.contains(&e.activity.kind))
        .collect()
}

/// Unread entries are never dropped, nor ones a later check could read again.
fn trim(inbox: &mut Inbox) {
    let floors: Vec<(String, u64)> = inbox
        .watches
        .iter()
        .map(|w| (Watch::key(&w.repository), since(w)))
        .collect();
    let mut kept = 0;
    inbox.entries.retain(|entry| {
        if !entry.read {
            return true;
        }
        if !entry.deleted {
            kept += 1;
        }
        let key = Watch::key(&entry.repository);
        let rereadable = floors
            .iter()
            .any(|(k, floor)| *k == key && entry.activity.at >= *floor);
        (!entry.deleted && kept <= KEPT_READ) || rereadable
    });
}

#[cfg(test)]
#[path = "sync_inbox_tests.rs"]
mod tests;
