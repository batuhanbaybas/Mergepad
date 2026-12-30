use serde::Serialize;

use crate::domain::error::ProviderError;

#[derive(Debug, Serialize)]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum CommandError {
    NotConfigured { variable: &'static str },
    InvalidConfig { variable: &'static str },
    NotSignedIn,
    AccessDenied,
    CodeExpired,
    Storage,
    Unauthorized,
    Forbidden,
    RateLimited { retry_after_secs: Option<u64> },
    Network,
    Unavailable,
    InvalidResponse,
    Rejected,
    AppRefused,
    ProtectedBranch,
    BranchMoved,
    NotFound,
}

impl From<ProviderError> for CommandError {
    fn from(error: ProviderError) -> Self {
        match error {
            ProviderError::NotConfigured { variable } => Self::NotConfigured { variable },
            ProviderError::InvalidConfig { variable } => Self::InvalidConfig { variable },
            ProviderError::NotSignedIn => Self::NotSignedIn,
            ProviderError::AccessDenied => Self::AccessDenied,
            ProviderError::CodeExpired => Self::CodeExpired,
            ProviderError::Storage => Self::Storage,
            ProviderError::Unauthorized => Self::Unauthorized,
            ProviderError::Forbidden => Self::Forbidden,
            ProviderError::RateLimited { retry_after_secs } => {
                Self::RateLimited { retry_after_secs }
            }
            ProviderError::Network => Self::Network,
            ProviderError::Unavailable => Self::Unavailable,
            ProviderError::InvalidResponse => Self::InvalidResponse,
            ProviderError::Rejected => Self::Rejected,
            ProviderError::AppRefused => Self::AppRefused,
            ProviderError::ProtectedBranch => Self::ProtectedBranch,
            ProviderError::BranchMoved => Self::BranchMoved,
            ProviderError::NotFound => Self::NotFound,
        }
    }
}
