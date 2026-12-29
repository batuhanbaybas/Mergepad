use std::fs;
use std::io::ErrorKind;
use std::path::PathBuf;

use crate::domain::error::ProviderError;
use crate::domain::inbox::{Inbox, InboxStore};

/// The inbox as one JSON file, replaced whole on every change.
pub struct InboxFile(PathBuf);

impl InboxFile {
    pub fn new(path: PathBuf) -> Self {
        Self(path)
    }
}

impl InboxStore for InboxFile {
    fn load(&self) -> Result<Inbox, ProviderError> {
        match fs::read(&self.0) {
            // A damaged file is reported, never silently replaced.
            Ok(bytes) => serde_json::from_slice(&bytes).map_err(|_| ProviderError::Storage),
            Err(error) if error.kind() == ErrorKind::NotFound => Ok(Inbox::default()),
            Err(_) => Err(ProviderError::Storage),
        }
    }

    fn save(&self, inbox: &Inbox) -> Result<(), ProviderError> {
        let write = || -> std::io::Result<()> {
            if let Some(folder) = self.0.parent() {
                fs::create_dir_all(folder)?;
            }
            let partial = self.0.with_extension("partial");
            let file = fs::File::create(&partial)?;
            serde_json::to_writer(&file, inbox)?;
            file.sync_all()?;
            fs::rename(&partial, &self.0)
        };
        write().map_err(|_| ProviderError::Storage)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_what_was_saved_and_reports_damage() {
        let path = std::env::temp_dir().join(format!("mergepad-{}.json", std::process::id()));
        let file = InboxFile::new(path.clone());
        assert_eq!(file.load(), Ok(Inbox::default()));
        file.save(&Inbox::default()).unwrap();
        assert_eq!(file.load(), Ok(Inbox::default()));
        fs::write(&path, "not json").unwrap();
        assert_eq!(file.load(), Err(ProviderError::Storage));
        fs::remove_file(path).unwrap();
    }
}
