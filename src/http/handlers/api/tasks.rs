use laravel::pagination::Paginator;
use laravel::prelude::*;

use crate::models::{Task, TaskStatus, User};

#[laravel::query]
pub struct ApiTaskFilters {
    pub status: Option<TaskStatus>,
}

/// `GET /api/tasks`: the caller's assigned tasks as paginated JSON...
pub async fn index(
    Authenticated(user): Authenticated<User>,
    Query(filters): Query<ApiTaskFilters>,
) -> laravel::Result<Json<Paginator<Task>>> {
    let tasks = Task::query()
        .filter(Task::assignee_id.eq(user.id))
        .filter(filters.status.map(|status| Task::status.eq(status)))
        .order_by(Task::id.desc())
        .paginate(25)
        .await?;

    Ok(Json(tasks))
}
