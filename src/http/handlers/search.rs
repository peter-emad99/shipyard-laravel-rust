use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde::Serialize;

use crate::models::{Project, Task, User};

#[laravel::query]
#[derive(Serialize)]
pub struct SearchQuery {
    #[default]
    #[validate(max_length(100))]
    pub q: String,
}

/// Full-text search over tasks (via `#[model(searchable)]`) plus a name match on projects...
pub async fn index(
    Authenticated(user): Authenticated<User>,
    Query(search): Query<SearchQuery>,
) -> laravel::Result<Page> {
    if search.q.trim().is_empty() {
        return Ok(inertia::render(
            "Search/Index",
            props! { search, tasks => (), projects => () },
        ));
    }

    let project_ids = user.projects().query().pluck(Project::id).await?;

    let tasks = Task::search(&search.q)
        .filter(Task::project_id.is_in(project_ids.clone()))
        .with(Task::project)
        .limit(20)
        .get()
        .await?;

    let projects = Project::query()
        .filter(Project::id.is_in(project_ids) & Project::name.contains(&search.q))
        .order_by(Project::name)
        .limit(10)
        .get()
        .await?;

    Ok(inertia::render("Search/Index", props! { search, tasks, projects }))
}
