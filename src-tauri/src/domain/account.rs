//! Who is signed in, for showing which account is connected.

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Account {
    pub username: String,
    /// Display name, when the user has set one.
    pub name: Option<String>,
    pub avatar_url: Option<String>,
}
