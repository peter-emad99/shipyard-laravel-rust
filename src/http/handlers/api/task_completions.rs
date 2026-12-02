use laravel::prelude::*;
use serde_json::{Value, json};

use crate::actions;
use crate::models::{Task, TaskPolicy, User};

/// `POST /api/tasks/{task}/completion`: completes a task and answers 201 with JSON...
pub async fn store(Authenticated(user): Authenticated<User>, task: Task) -> laravel::Result<(StatusCode, Json<Value>)> {
    user.authorize(TaskPolicy::update, &task).await?;

    let task = actions::tasks::complete(task, &user).await?;

    Ok((
        StatusCode::CREATED,
        Json(json!({ "id": task.id, "completed_at": task.completed_at })),
    ))
}
