//! Alert settings in a small local file.
use std::path::PathBuf;
use std::sync::RwLock;

use crate::domain::alerts::AlertSettings;
use crate::domain::error::ProviderError;

#[derive(Default)]
pub struct AlertStore {
    path: RwLock<Option<PathBuf>>,
    current: RwLock<AlertSettings>,
}

impl AlertStore {
    /// A missing or damaged file means the defaults: alerts on.
    pub fn load(&self, path: PathBuf) {
        let saved = std::fs::read(&path)
            .ok()
            .and_then(|bytes| serde_json::from_slice::<AlertSettings>(&bytes).ok())
            .filter(AlertSettings::is_valid);
        if let (Ok(mut current), Ok(mut stored)) = (self.current.write(), self.path.write()) {
            *current = saved.unwrap_or_default();
            *stored = Some(path);
        }
    }

    pub fn get(&self) -> AlertSettings {
        self.current.read().map(|s| *s).unwrap_or_default()
    }

    pub fn set(&self, settings: AlertSettings) -> Result<(), ProviderError> {
        if !settings.is_valid() {
            return Err(ProviderError::Storage);
        }
        let path = self.path.read().map_err(|_| ProviderError::Storage)?;
        let path = path.as_ref().ok_or(ProviderError::Storage)?;
        if let Some(folder) = path.parent() {
            std::fs::create_dir_all(folder).map_err(|_| ProviderError::Storage)?;
        }
        let json = serde_json::to_vec(&settings).map_err(|_| ProviderError::Storage)?;
        std::fs::write(path, json).map_err(|_| ProviderError::Storage)?;
        *self.current.write().map_err(|_| ProviderError::Storage)? = settings;
        Ok(())
    }
}
