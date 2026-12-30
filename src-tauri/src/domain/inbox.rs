use serde::{Deserialize, Serialize};

use super::activity::{Activity, ActivityKind, Heads, Tips};
use super::error::ProviderError;
use super::repository::{ProviderKind, Repository};

/// A repository the user wants to hear about.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Watch {
    pub repository: Repository,
    /// What is shown and notified; everything else is still recorded.
    pub kinds: Vec<ActivityKind>,
    /// Nothing before this is of interest.
    pub started_at: u64,
    /// The checkpoint: everything up to here has been stored.
    pub checked_at: Option<u64>,
    pub error: Option<String>,
    #[serde(default)]
    pub heads: Heads,
    /// `None` until the branches have been looked at once.
    #[serde(default)]
    pub tips: Option<Tips>,
    /// Also tell about what the user did.
    #[serde(default)]
    pub include_own: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Entry {
    pub repository: Repository,
    pub activity: Activity,
    pub read: bool,
    /// Hidden by the user. Kept while a check could still report it again.
    #[serde(default)]
    pub deleted: bool,
}

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Inbox {
    #[serde(default)]
    pub watches: Vec<Watch>,
    /// Newest first.
    #[serde(default)]
    pub entries: Vec<Entry>,
}

pub trait InboxStore {
    fn load(&self) -> Result<Inbox, ProviderError>;
    /// All or nothing.
    fn save(&self, inbox: &Inbox) -> Result<(), ProviderError>;
}

impl Entry {
    /// Unique in the whole inbox.
    pub fn id(&self) -> String {
        format!("{}/{}", Watch::key(&self.repository), self.activity.id)
    }
}

impl Watch {
    /// Unique across providers and self-hosted instances.
    pub fn key(repository: &Repository) -> String {
        let Repository {
            provider, host, id, ..
        } = repository;
        format!("{provider:?}:{host}:{id}")
    }
}

impl Inbox {
    /// Drops everything about one provider.
    pub fn forget(&mut self, provider: ProviderKind) {
        self.watches.retain(|w| w.repository.provider != provider);
        self.entries.retain(|e| e.repository.provider != provider);
    }

    pub fn watch(&mut self, key: &str) -> Option<&mut Watch> {
        self.watches
            .iter_mut()
            .find(|w| Watch::key(&w.repository) == key)
    }

    pub fn delete(&mut self, ids: &[String]) {
        for entry in &mut self.entries {
            if ids.contains(&entry.id()) {
                entry.deleted = true;
                entry.read = true;
            }
        }
    }

    /// Entries of the kinds the user chose for their repository. Those of a
    /// repository no longer watched stay until read.
    pub fn visible(&self) -> impl Iterator<Item = &Entry> {
        self.entries.iter().filter(|e| !e.deleted).filter(|entry| {
            let key = Watch::key(&entry.repository);
            self.watches
                .iter()
                .find(|w| Watch::key(&w.repository) == key)
                .map_or(!entry.read, |w| w.kinds.contains(&entry.activity.kind))
        })
    }
}
