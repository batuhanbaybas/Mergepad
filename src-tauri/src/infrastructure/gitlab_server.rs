//! The company's own GitLab, entered in the app and kept in a local file.
//! It holds an address and a public application ID, never a token.
use std::path::PathBuf;
use std::sync::RwLock;

use reqwest::Url;
use serde::{Deserialize, Serialize};

use super::config::base_url;
use crate::domain::error::ProviderError;

const VARIABLE: &str = "the GitLab server";

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GitLabServer {
    pub url: String,
    pub client_id: String,
}

impl GitLabServer {
    /// Refuses anything a token could leak through: plain HTTP to a remote
    /// host, or credentials and extras inside the address.
    pub fn new(url: &str, client_id: &str) -> Result<Self, ProviderError> {
        let invalid = ProviderError::InvalidConfig { variable: VARIABLE };
        let url = url.trim();
        let url = if url.contains("://") {
            url.to_owned()
        } else {
            format!("https://{url}")
        };
        let parsed = base_url(VARIABLE, &url)?;
        let client_id = client_id.trim();
        let plain = parsed.username().is_empty()
            && parsed.password().is_none()
            && parsed.query().is_none()
            && parsed.fragment().is_none();
        let id_ok = !client_id.is_empty() && client_id.bytes().all(|b| b.is_ascii_alphanumeric());
        // A secret pasted by mistake must not end up in a file.
        if !plain || !id_ok || parsed.host_str() == Some("gitlab.com") {
            return Err(invalid);
        }
        Ok(Self {
            url: parsed.as_str().trim_end_matches('/').to_owned(),
            client_id: client_id.to_owned(),
        })
    }
}

#[derive(Default)]
pub struct ServerStore {
    path: RwLock<Option<PathBuf>>,
    current: RwLock<Option<GitLabServer>>,
}

impl ServerStore {
    /// Reads what was saved. A missing or damaged file means no server.
    pub fn load(&self, path: PathBuf) {
        let saved = std::fs::read(&path)
            .ok()
            .and_then(|bytes| serde_json::from_slice::<GitLabServer>(&bytes).ok())
            .and_then(|s| GitLabServer::new(&s.url, &s.client_id).ok());
        if let (Ok(mut current), Ok(mut stored)) = (self.current.write(), self.path.write()) {
            *current = saved;
            *stored = Some(path);
        }
    }

    pub fn get(&self) -> Option<GitLabServer> {
        self.current.read().ok().and_then(|server| server.clone())
    }

    pub fn url(&self) -> Result<Url, ProviderError> {
        let server = self
            .get()
            .ok_or(ProviderError::NotConfigured { variable: VARIABLE })?;
        base_url(VARIABLE, &server.url)
    }

    pub fn set(&self, server: Option<GitLabServer>) -> Result<(), ProviderError> {
        let path = self.path.read().map_err(|_| ProviderError::Storage)?;
        let path = path.as_ref().ok_or(ProviderError::Storage)?;
        match &server {
            Some(server) => {
                if let Some(folder) = path.parent() {
                    std::fs::create_dir_all(folder).map_err(|_| ProviderError::Storage)?;
                }
                let json = serde_json::to_vec(server).map_err(|_| ProviderError::Storage)?;
                std::fs::write(path, json).map_err(|_| ProviderError::Storage)?;
            }
            None if path.exists() => {
                std::fs::remove_file(path).map_err(|_| ProviderError::Storage)?;
            }
            None => {}
        }
        *self.current.write().map_err(|_| ProviderError::Storage)? = server;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_a_bare_company_address() {
        let server = GitLabServer::new(" git.acme.com/gitlab/ ", "abc123").unwrap();
        assert_eq!(server.url, "https://git.acme.com/gitlab");
    }

    #[test]
    fn refuses_unsafe_addresses_and_secrets() {
        for url in [
            "http://git.acme.com",
            "https://u:p@git.acme.com",
            "gitlab.com",
        ] {
            assert!(GitLabServer::new(url, "abc").is_err(), "{url}");
        }
        assert!(GitLabServer::new("git.acme.com", "gloas-secret").is_err());
    }

    #[test]
    fn remembers_and_forgets_the_server() {
        let path = std::env::temp_dir().join(format!("mergepad-server-{}", std::process::id()));
        let store = ServerStore::default();
        store.load(path.clone());
        let server = GitLabServer::new("git.acme.com", "abc").unwrap();
        store.set(Some(server.clone())).unwrap();
        let again = ServerStore::default();
        again.load(path.clone());
        assert_eq!(again.get(), Some(server));
        again.set(None).unwrap();
        assert!(!path.exists() && again.get().is_none());
    }
}
