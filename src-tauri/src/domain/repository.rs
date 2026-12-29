#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum ProviderKind {
    GitHub,
    GitLab,
}

/// Provider-neutral repository (a GitLab "project").
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Repository {
    pub provider: ProviderKind,
    /// Host of the instance, so self-hosted IDs never collide.
    pub host: String,
    /// ID as issued by the provider.
    pub id: String,
    pub full_name: String,
    pub url: String,
    pub is_private: bool,
    pub description: Option<String>,
}
