use laravel::event::{Event, listener};
use laravel::model::{Created, Deleted, Updated};
use laravel::notification;
use laravel::prelude::*;
use laravel::queue::events::JobProcessed;
use laravel::workflow::events::RunFailed;

use crate::events::{TaskAssigned, TaskChanged, TaskCompleted};
use crate::jobs::{DeliverWebhook, ForgetProjectStats};
use crate::models::{Activity, Comment, Project, Task, User};
use crate::notifications::TaskAssignedNotice;
use crate::workflows::OnboardUser;

#[listener]
pub async fn start_onboarding(event: Event<Created<User>>) -> laravel::Result<()> {
    OnboardUser {
        user_id: event.model.id,
    }
    .start()
    .unique(format!("onboarding.{}", event.model.id))
    .await?;

    Ok(())
}

#[listener]
pub async fn record_task_created(event: Event<Created<Task>>) -> laravel::Result<()> {
    let task = &event.model;

    Activity::record_for_task(task, Some(task.creator_id), format!("created “{}”", task.title)).await?;

    broadcast_change(task, "created").await
}

#[listener]
pub async fn record_task_updated(event: Event<Updated<Task>>) -> laravel::Result<()> {
    let task = &event.model;

    if event.changes.has(Task::status) {
        let status = serde_json::to_value(task.status)?;
        let label = status.as_str().unwrap_or_default().headline();

        Activity::record_for_task(task, None, format!("moved “{}” to {label}", task.title)).await?;
    }

    broadcast_change(task, "updated").await
}

#[listener]
pub async fn record_task_deleted(event: Event<Deleted<Task>>) -> laravel::Result<()> {
    broadcast_change(&event.model, "deleted").await
}

#[listener(queued, tries = 3, backoff = 10.seconds())]
pub async fn notify_assignee(event: Event<TaskAssigned>) -> laravel::Result<()> {
    if event.assignee_id == event.assigned_by {
        return Ok(());
    }

    let Some(assignee) = User::find(event.assignee_id).await? else {
        return Ok(());
    };

    let task = Task::query().with(Task::project).find_or_fail(event.task_id).await?;
    let assigner = User::find_or_fail(event.assigned_by).await?;

    notification::to(&assignee)
        .send(TaskAssignedNotice::new(task, &assigner)?)
        .await
}

#[listener(queued)]
pub async fn deliver_completion_webhook(event: Event<TaskCompleted>) -> laravel::Result<()> {
    let task = Task::find_or_fail(event.task_id).await?;
    let project = Project::find_or_fail(task.project_id).await?;

    if project.webhook_url.is_none() {
        return Ok(());
    }

    DeliverWebhook {
        project_id: project.id,
        event: "task.completed".into(),
        payload: serde_json::json!({
            "task": { "id": task.id, "title": task.title },
            "completed_by": event.completed_by,
        }),
    }
    .dispatch()
    .await?;

    Ok(())
}

#[listener]
pub async fn warn_about_slow_jobs(event: Event<JobProcessed>) {
    if event.duration > 5.seconds() {
        tracing::warn!(job = %event.job.name, duration = %event.duration, "slow job");
    }
}

#[listener]
pub async fn log_failed_workflow(event: Event<RunFailed>) {
    tracing::error!(run = %event.run_id, error = %event.error, "a workflow run failed");
}

async fn broadcast_change(task: &Task, action: &str) -> laravel::Result<()> {
    TaskChanged {
        project_id: task.project_id,
        task_id: task.id,
        action: action.into(),
    }
    .dispatch()
    .await?;

    ForgetProjectStats {
        project_id: task.project_id,
    }
    .dispatch()
    .await?;

    Ok(())
}

#[listener]
pub async fn broadcast_new_comment(event: Event<Created<Comment>>) -> laravel::Result<()> {
    let task = Task::find_or_fail(event.model.task_id).await?;

    TaskChanged {
        project_id: task.project_id,
        task_id: task.id,
        action: "commented".into(),
    }
    .dispatch()
    .await?;

    Ok(())
}
