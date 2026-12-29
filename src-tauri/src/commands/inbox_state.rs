use std::path::PathBuf;
use std::time::Instant;

use tokio::sync::Mutex;

use crate::domain::error::ProviderError;
use crate::domain::inbox::{Inbox, InboxStore};
use crate::infrastructure::inbox_file::InboxFile;

pub struct InboxState {
    file: Mutex<InboxFile>,
    /// Held for the length of a check; says when the last one ended.
    pub syncing: Mutex<Option<Instant>>,
}

impl InboxState {
    pub fn new(path: PathBuf) -> Self {
        Self {
            file: Mutex::new(InboxFile::new(path)),
            syncing: Mutex::new(None),
        }
    }

    pub async fn read(&self) -> Result<Inbox, ProviderError> {
        self.file.lock().await.load()
    }

    /// Loads, changes and saves without anything else in between.
    pub async fn change<T>(
        &self,
        change: impl FnOnce(&mut Inbox) -> T,
    ) -> Result<T, ProviderError> {
        let file = self.file.lock().await;
        let mut inbox = file.load()?;
        let result = change(&mut inbox);
        file.save(&inbox)?;
        Ok(result)
    }
}
