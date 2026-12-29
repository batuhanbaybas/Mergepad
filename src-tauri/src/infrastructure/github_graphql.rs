//! Review threads and their resolution exist only in GitHub's GraphQL API.
use std::collections::HashMap;

use serde::Deserialize;
use serde_json::{Value, json};

use super::github::GitHub;
use super::http_write;
use crate::domain::error::ProviderError;
use crate::domain::pull_request::RepositoryRef;
use crate::domain::review::Thread;

const THREADS: &str = "query($owner: String!, $name: String!, $number: Int!, $after: String) {
  repository(owner: $owner, name: $name) { pullRequest(number: $number) {
    reviewThreads(first: 100, after: $after) {
      pageInfo { hasNextPage endCursor }
      nodes { id isResolved comments(first: 1) { nodes { databaseId } } } } } } }";

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Node {
    id: String,
    is_resolved: bool,
    comments: Comments,
}

#[derive(Deserialize)]
struct Comments {
    nodes: Vec<First>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct First {
    database_id: u64,
}

impl GitHub {
    /// Errors arrive with status 200, so they are checked here.
    async fn graphql(&self, query: &str, variables: Value) -> Result<Value, ProviderError> {
        let body = json!({ "query": query, "variables": variables });
        let url = self.url("graphql")?;
        let mut answer: Value =
            http_write::post_for(self.client(), url, &self.headers()?, &body).await?;
        if answer.get("errors").is_some() {
            return Err(ProviderError::Rejected);
        }
        Ok(answer["data"].take())
    }

    /// Threads of a pull request, keyed by the id of their first comment.
    pub(super) async fn threads(
        &self,
        repository: &RepositoryRef,
        number: u64,
    ) -> Result<HashMap<u64, Thread>, ProviderError> {
        let (owner, name) = repository
            .full_name()
            .split_once('/')
            .ok_or(ProviderError::InvalidResponse)?;
        let mut found = HashMap::new();
        let mut after = Value::Null;
        for _ in 0..50 {
            let variables =
                json!({ "owner": owner, "name": name, "number": number, "after": after });
            let mut data = self.graphql(THREADS, variables).await?;
            let mut page = data["repository"]["pullRequest"]["reviewThreads"].take();
            let nodes: Vec<Node> = serde_json::from_value(page["nodes"].take())
                .map_err(|_| ProviderError::InvalidResponse)?;
            for node in nodes {
                if let Some(first) = node.comments.nodes.first() {
                    let thread = Thread {
                        id: node.id,
                        root: first.database_id.to_string(),
                        resolved: Some(node.is_resolved),
                    };
                    found.insert(first.database_id, thread);
                }
            }
            if page["pageInfo"]["hasNextPage"] != true {
                return Ok(found);
            }
            after = page["pageInfo"]["endCursor"].take();
        }
        Err(ProviderError::InvalidResponse)
    }

    pub(super) async fn resolve(&self, thread: &str, resolved: bool) -> Result<(), ProviderError> {
        let name = if resolved {
            "resolveReviewThread"
        } else {
            "unresolveReviewThread"
        };
        let mutation = format!(
            "mutation($id: ID!) {{ {name}(input: {{threadId: $id}}) {{ thread {{ id }} }} }}"
        );
        self.graphql(&mutation, json!({ "id": thread })).await?;
        Ok(())
    }
}
