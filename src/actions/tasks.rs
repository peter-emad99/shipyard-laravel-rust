use laravel::model::update;
use laravel::time::Timestamp;
use laravel::workflow::{self, RunInfo};

use crate::events::{TaskAssigned, TaskCompleted};
use crate::models::{Task, TaskStatus, User};
use crate::workflows::{ReviewTask, checks, decision};

pub async fn complete(mut task: Task, actor: &User) -> laravel::Result<Task> {
    if task.is_done() {
        return Ok(task);
    }

    update!(task {
        status: TaskStatus::Done,
        completed_at: laravel::now()
    })
    .await?;

    TaskCompleted {
        task_id: task.id,
        completed_by: actor.id,
    }
    .dispatch()
    .await?;

    Ok(task)
}

pub async fn reopen(mut task: Task) -> laravel::Result<Task> {
    update!(task {
        status: TaskStatus::Todo,
        completed_at: None::<Timestamp>
    })
    .await?;

    Ok(task)
}

/// Reacts to the fields a task update changed: starting the review workflow, notifying a new
/// assignee, and stamping completion...
pub async fn changed(
    task: Task,
    actor: &User,
    previous_status: TaskStatus,
    previous_assignee: Option<i64>,
) -> laravel::Result<Task> {
    if task.assignee_id != previous_assignee
        && let Some(assignee_id) = task.assignee_id
    {
        TaskAssigned {
            task_id: task.id,
            assignee_id,
            assigned_by: actor.id,
        }
        .dispatch()
        .await?;
    }

    if task.status == previous_status {
        return Ok(task);
    }

    if previous_status == TaskStatus::Review
        && let Some(run) = waiting_review(task.id).await?
    {
        workflow::cancel(run.id()).reason("the task left review").await?;
    }

    match task.status {
        TaskStatus::Review => {
            ReviewTask { task_id: task.id }
                .start()
                .unique(format!("tasks.{}.review", task.id))
                .await?;

            Ok(task)
        }
        TaskStatus::Done => complete(task, actor).await,
        _ => clear_completion(task).await,
    }
}

async fn waiting_review(task_id: i64) -> laravel::Result<Option<RunInfo>> {
    match workflow::waiting_for(decision(task_id)).await? {
        Some(run) => Ok(Some(run)),
        None => workflow::waiting_for(checks(task_id)).await,
    }
}

async fn clear_completion(mut task: Task) -> laravel::Result<Task> {
    if task.is_done() {
        update!(task {
            completed_at: None::<Timestamp>
        })
        .await?;
    }

    Ok(task)
}
