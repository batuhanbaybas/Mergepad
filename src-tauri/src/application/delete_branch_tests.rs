use std::sync::Mutex;

use super::*;
use crate::domain::branch::Branch;

struct Fake {
    branch: Branch,
    removed: Mutex<usize>,
}

impl BranchProvider for Fake {
    async fn branch(&self, _: &RepositoryRef, _: &BranchName) -> Result<Branch, ProviderError> {
        Ok(self.branch.clone())
    }

    async fn remove_branch(&self, _: &RepositoryRef, _: &BranchName) -> Result<(), ProviderError> {
        *self.removed.lock().unwrap() += 1;
        Ok(())
    }
}

async fn attempt(change: fn(&mut Branch)) -> (Result<(), ProviderError>, usize) {
    let mut branch = Branch {
        name: "fix".to_owned(),
        is_protected: false,
        is_default: false,
        sha: "abc".to_owned(),
    };
    change(&mut branch);
    let fake = Fake {
        branch,
        removed: Mutex::new(0),
    };
    let repository = RepositoryRef::new("1", "a/b").unwrap();
    let name = BranchName::new("fix").unwrap();
    let result = delete_branch(&fake, &repository, &name, "abc").await;
    let removed = *fake.removed.lock().unwrap();
    (result, removed)
}

#[tokio::test]
async fn deletes_an_ordinary_branch() {
    assert_eq!(attempt(|_| {}).await, (Ok(()), 1));
}

#[tokio::test]
async fn never_deletes_a_protected_or_default_branch() {
    let refused = (Err(ProviderError::ProtectedBranch), 0);
    assert_eq!(attempt(|b| b.is_protected = true).await, refused);
    assert_eq!(attempt(|b| b.is_default = true).await, refused);
}

#[tokio::test]
async fn keeps_a_branch_that_moved() {
    let moved = attempt(|b| b.sha = "def".to_owned()).await;
    assert_eq!(moved, (Err(ProviderError::BranchMoved), 0));
}

#[test]
fn rejects_names_that_could_leave_the_path() {
    assert!(BranchName::new("feature/x").is_ok());
    assert!(BranchName::new("a/../b").is_err());
    assert!(BranchName::new("").is_err());
}
