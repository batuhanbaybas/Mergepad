use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
#[allow(clippy::enum_variant_names)] // They are the products' names.
pub enum ProviderKind {
    GitHub,
    GitLab,
    /// A GitLab of the user's company, next to gitlab.com.
    #[serde(rename = "gitlabServer")]
    GitLabServer,
}

/// Provider-neutral repository (a GitLab "project").
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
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
