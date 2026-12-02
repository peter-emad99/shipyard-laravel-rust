use laravel::inertia::Page;
use laravel::prelude::*;

use crate::http::handlers::projects::{self, TaskBoardFilters};
use crate::models::{Project, User};

/// The Kanban view of the project page, behind the `kanban_board` feature flag (see `src/routes/web.rs`)...
pub async fn show(
    user: Authenticated<User>,
    session: Session,
    project: Project,
    filters: Query<TaskBoardFilters>,
) -> laravel::Result<Page> {
    projects::page(user, session, project, filters, "board").await
}
