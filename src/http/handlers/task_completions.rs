use laravel::inertia;
use laravel::prelude::*;

use crate::actions;
use crate::models::{Task, TaskPolicy, User};

pub async fn store(Authenticated(user): Authenticated<User>, task: Task) -> laravel::Result<Redirect> {
    user.authorize(TaskPolicy::update, &task).await?;

    let task = actions::tasks::complete(task, &user).await?;

    inertia::flash("toast", format!("Completed “{}”. 🎉", task.title))?;

    Ok(Redirect::back())
}

pub async fn destroy(Authenticated(user): Authenticated<User>, task: Task) -> laravel::Result<Redirect> {
    user.authorize(TaskPolicy::update, &task).await?;

    actions::tasks::reopen(task).await?;

    Ok(Redirect::back())
}
