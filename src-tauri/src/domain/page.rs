use super::error::ProviderError;

/// One screenful of a list; the rest stays with the provider until asked for.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Page<T> {
    pub items: Vec<T>,
    pub has_next: bool,
}

impl<T> Page<T> {
    pub fn map<U>(self, change: impl FnMut(T) -> U) -> Page<U> {
        Page {
            items: self.items.into_iter().map(change).collect(),
            has_next: self.has_next,
        }
    }
}

/// Counts from 1.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct PageNumber(u32);

impl PageNumber {
    pub const SIZE: u32 = 25;

    pub fn new(value: u32) -> Result<Self, ProviderError> {
        (1..=10_000)
            .contains(&value)
            .then_some(Self(value))
            .ok_or(ProviderError::Rejected)
    }

    pub fn get(self) -> u32 {
        self.0
    }
}
