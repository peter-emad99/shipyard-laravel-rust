use laravel::broadcast;
use laravel::event::{Event, listener};
use laravel::model::{Changes, Created, Deleted, Updated};
use laravel::notification;
use laravel::prelude::*;
use laravel::queue::events::JobProcessed;
use laravel::workflow::events::RunFailed;
use serde::Serialize;

use crate::events::{
    CommentDeleted, CommentPosted, ProjectChanged, TaskAssigned, TaskChanged, TaskCompleted, TaskDeleted,
};
use crate::jobs::{DeliverWebhook, RefreshProjectStats};
use crate::models::{Activity, Comment, Project, Task, User};
use crate::notifications::TaskAssignedNotice;
use crate::support::actor;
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
    let actor_id = actor::id().or(Some(task.creator_id));
    let summary = format!("created “{}”", task.title);

    Activity::record_for_task(task, actor_id, &summary).await?;

    broadcast_task(task, "created", actor_id, Some(summary)).await
}

#[listener]
pub async fn record_task_updated(event: Event<Updated<Task>>) -> laravel::Result<()> {
    let task = &event.model;
    let summary = describe_task_changes(task, &event.changes).await?;

    if let Some(summary) = &summary {
        Activity::record_for_task(task, actor::id(), summary).await?;
    }

    broadcast_task(task, "updated", actor::id(), summary).await
}

/// The task's own activities point at a row that's gone, so the project records the deletion...
#[listener]
pub async fn record_task_deleted(event: Event<Deleted<Task>>) -> laravel::Result<()> {
    let task = &event.model;
    let summary = format!("deleted “{}”", task.title);

    if let Some(project) = Project::find(task.project_id).await? {
        Activity::record_for_project(&project, actor::id(), &summary).await?;
    }

    TaskDeleted {
        task_id: task.id,
        actor_id: actor::id(),
        actor: name_of(actor::id()).await?,
    }
    .dispatch()
    .await?;

    broadcast_task(task, "deleted", actor::id(), Some(summary)).await
}

#[listener]
pub async fn record_project_updated(event: Event<Updated<Project>>) -> laravel::Result<()> {
    let project = &event.model;
    let changes = &event.changes;

    let summary = if changes.has(Project::archived_at) {
        match project.archived_at {
            Some(_) => "archived the project".to_string(),
            None => "restored the project".to_string(),
        }
    } else if changes.has(Project::name) {
        format!("renamed the project to “{}”", project.name)
    } else {
        "updated the project".to_string()
    };

    record_project_change(project, summary).await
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

#[listener]
pub async fn broadcast_new_comment(event: Event<Created<Comment>>) -> laravel::Result<()> {
    let comment = &event.model;
    let task = Task::find_or_fail(comment.task_id).await?;
    let author = User::find_or_fail(comment.user_id).await?;
    let summary = format!("commented on “{}”", task.title);

    broadcast::event(CommentPosted {
        task_id: task.id,
        comment: comment.entry(&author),
    })
    .to_others()
    .await?;

    broadcast_task(&task, "commented", Some(author.id), Some(summary)).await
}

#[listener]
pub async fn broadcast_deleted_comment(event: Event<Deleted<Comment>>) -> laravel::Result<()> {
    broadcast::event(CommentDeleted {
        task_id: event.model.task_id,
        comment_id: event.model.id,
    })
    .to_others()
    .await?;

    match Task::find(event.model.task_id).await? {
        Some(task) => broadcast_task(&task, "uncommented", Some(event.model.user_id), None).await,
        None => Ok(()),
    }
}

/// Memberships are written through the pivot, which dispatches no model events, so the members
/// handlers call this themselves...
pub async fn record_project_change(project: &Project, summary: String) -> laravel::Result<()> {
    let actor_id = actor::id();

    Activity::record_for_project(project, actor_id, &summary).await?;

    ProjectChanged {
        project_id: project.id,
        actor_id,
        actor: name_of(actor_id).await?,
        summary: Some(summary),
    }
    .dispatch()
    .await
}

/// The checklist is replaced as a whole, so its handler announces it once rather than per item...
pub async fn record_checklist_change(task: &Task) -> laravel::Result<()> {
    broadcast_task(task, "checklist", actor::id(), None).await
}

async fn describe_task_changes(task: &Task, changes: &Changes<Task>) -> laravel::Result<Option<String>> {
    let title = &task.title;
    let mut parts = Vec::new();

    if changes.has(Task::status) {
        parts.push(format!("moved “{title}” to {}", label(task.status)?));
    }

    if changes.has(Task::assignee_id) {
        parts.push(match name_of(task.assignee_id).await? {
            Some(name) => format!("assigned “{title}” to {name}"),
            None => format!("unassigned “{title}”"),
        });
    }

    if changes.has(Task::priority) {
        parts.push(format!(
            "set “{title}” to {} priority",
            label(task.priority)?.to_lowercase()
        ));
    }

    if changes.has(Task::due_on) {
        parts.push(match task.due_on {
            Some(day) => format!("made “{title}” due {}", day.strftime("%b %-d")),
            None => format!("cleared the due date of “{title}”"),
        });
    }

    if changes.has(Task::title) {
        let previous: &String = changes.old(Task::title);
        parts.push(format!("renamed “{previous}” to “{title}”"));
    }

    if changes.has(Task::body) {
        parts.push(format!("edited the description of “{title}”"));
    }

    Ok((!parts.is_empty()).then(|| parts.join(", ")))
}

fn label(value: impl Serialize) -> laravel::Result<String> {
    let value = serde_json::to_value(value)?;

    Ok(value.as_str().unwrap_or_default().headline())
}

async fn name_of(user_id: Option<i64>) -> laravel::Result<Option<String>> {
    match user_id {
        Some(id) => Ok(User::find(id).await?.map(|user| user.name)),
        None => Ok(None),
    }
}

async fn broadcast_task(
    task: &Task,
    action: &str,
    actor_id: Option<i64>,
    summary: Option<String>,
) -> laravel::Result<()> {
    // The tab that made the change gets the new props in its own response...
    broadcast::event(TaskChanged {
        project_id: task.project_id,
        task_id: task.id,
        action: action.into(),
        actor_id,
        actor: name_of(actor_id).await?,
        summary,
    })
    .to_others()
    .await?;

    RefreshProjectStats {
        project_id: task.project_id,
    }
    .dispatch()
    .await?;

    Ok(())
}
