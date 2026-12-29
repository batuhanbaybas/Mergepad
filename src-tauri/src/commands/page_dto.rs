use serde::Serialize;

use crate::domain::page::Page;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PageDto<T> {
    items: Vec<T>,
    has_next: bool,
}

impl<T> PageDto<T> {
    pub fn from_page<U: Into<T>>(page: Page<U>) -> Self {
        let page = page.map(Into::into);
        Self {
            items: page.items,
            has_next: page.has_next,
        }
    }
}
