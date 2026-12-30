/// User-safe failures. Never carries tokens or response bodies.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ProviderError {
    NotConfigured {
        variable: &'static str,
    },
    InvalidConfig {
        variable: &'static str,
    },
    NotSignedIn,
    AccessDenied,
    CodeExpired,
    Storage,
    Unauthorized,
    Forbidden,
    RateLimited {
        retry_after_secs: Option<u64>,
    },
    Network,
    Unavailable,
    InvalidResponse,
    /// The provider did not accept what was sent.
    Rejected,
    /// The provider does not accept the registered application.
    AppRefused,
    ProtectedBranch,
    /// The branch has commits the user has not seen.
    BranchMoved,
    NotFound,
}
