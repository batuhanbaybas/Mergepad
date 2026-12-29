use super::*;
use crate::domain::activity::Head;
use crate::domain::repository::{ProviderKind, Repository};

fn inbox() -> (Inbox, String) {
    let repository = Repository {
        provider: ProviderKind::GitHub,
        host: "github.com".to_owned(),
        id: "1".to_owned(),
        full_name: "a/b".to_owned(),
        url: "https://github.com/a/b".to_owned(),
        is_private: false,
        description: None,
    };
    let key = Watch::key(&repository);
    let watch = Watch {
        repository,
        kinds: vec![ActivityKind::Merged, ActivityKind::NewCommits],
        started_at: 1_000,
        checked_at: None,
        error: None,
        heads: Default::default(),
        tips: None,
        include_own: false,
    };
    let inbox = Inbox {
        watches: vec![watch],
        entries: Vec::new(),
    };
    (inbox, key)
}

fn found(activities: &[(&str, ActivityKind, u64)], head: &str) -> Collected {
    Collected {
        activities: activities
            .iter()
            .map(|(id, kind, at)| Activity {
                id: (*id).to_owned(),
                kind: *kind,
                number: 3,
                title: String::new(),
                actor: "kim".to_owned(),
                at: *at,
                own: false,
                branch: None,
            })
            .collect(),
        heads: [(
            3,
            Head {
                sha: head.to_owned(),
                title: "Fix".to_owned(),
                mine: false,
            },
        )]
        .into(),
        tips: Default::default(),
    }
}

#[test]
fn stores_each_event_once_across_overlapping_checks() {
    let (mut inbox, key) = inbox();
    let events = [("m", ActivityKind::Merged, 2_000)];
    assert_eq!(apply(&mut inbox, &key, found(&events, "a"), 2_001).len(), 1);
    assert_eq!(apply(&mut inbox, &key, found(&events, "a"), 2_002).len(), 0);
    assert_eq!(inbox.entries.len(), 1);
}

#[test]
fn ignores_history_from_before_the_repository_was_watched() {
    let (mut inbox, key) = inbox();
    let old = [("m", ActivityKind::Merged, 999)];
    apply(&mut inbox, &key, found(&old, "a"), 2_000);
    assert!(inbox.entries.is_empty());
}

#[test]
fn reports_new_commits_when_a_head_moves() {
    let (mut inbox, key) = inbox();
    assert!(apply(&mut inbox, &key, found(&[], "a"), 2_000).is_empty());
    let new = apply(&mut inbox, &key, found(&[], "b"), 3_000);
    assert_eq!(new[0].activity.kind, ActivityKind::NewCommits);
}

#[test]
fn records_unwanted_kinds_without_announcing_them() {
    let (mut inbox, key) = inbox();
    let events = [("c", ActivityKind::Commented, 2_000)];
    assert!(apply(&mut inbox, &key, found(&events, "a"), 2_001).is_empty());
    assert_eq!(inbox.entries.len(), 1);
    assert_eq!(inbox.visible().count(), 0);
}

#[test]
fn asks_again_from_before_the_checkpoint() {
    let (mut inbox, key) = inbox();
    apply(&mut inbox, &key, found(&[], "a"), 5_000);
    assert_eq!(since(inbox.watch(&key).unwrap()), 5_000 - OVERLAP_SECS);
}

#[test]
fn keeps_own_actions_only_when_asked_to() {
    let (mut inbox, key) = inbox();
    let own = || {
        let mut found = found(&[("m", ActivityKind::Merged, 2_000)], "a");
        found.activities[0].own = true;
        found
    };
    apply(&mut inbox, &key, own(), 2_001);
    assert!(inbox.entries.is_empty());
    inbox.watch(&key).unwrap().include_own = true;
    assert_eq!(apply(&mut inbox, &key, own(), 2_002).len(), 1);
}

#[test]
fn a_deleted_entry_stays_gone_when_read_again() {
    let (mut inbox, key) = inbox();
    let events = [("m", ActivityKind::Merged, 2_000)];
    apply(&mut inbox, &key, found(&events, "a"), 2_001);
    inbox.delete(&[inbox.entries[0].id()]);
    assert!(apply(&mut inbox, &key, found(&events, "a"), 2_002).is_empty());
    assert_eq!(inbox.visible().count(), 0);
}
