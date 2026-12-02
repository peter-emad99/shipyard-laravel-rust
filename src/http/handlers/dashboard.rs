use laravel::cache;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use laravel::queue;
use laravel::task;
use serde::{Deserialize, Serialize};
use serde_json::json;

use crate::features;
use crate::models::{Activity, Project, Subject, Task, TaskStatus, User};

#[derive(Serialize, Deserialize)]
pub struct Stats {
    pub projects: u64,
    pub open: u64,
    pub overdue: u64,
    pub done_this_week: u64,
}

pub async fn show(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let user_id = user.id;
    let project_ids = user
        .projects()
        .query()
        .filter(Project::active())
        .pluck(Project::id)
        .await?;
    let insights = user.features().active(features::dashboard_insights).await?;

    let stats = cache::remember(&format!("dashboard:{user_id}:stats"), 1.minutes(), async || {
        stats_for(user_id, &project_ids).await
    })
    .await?;

    let due_soon = Task::query()
        .filter(Task::assignee_id.eq(user_id) & Task::open())
        .with(Task::project)
        .order_by(Task::due_on)
        .limit(6)
        .get()
        .await?;

    let feed_ids = project_ids.clone();
    let insight_ids = project_ids.clone();

    Ok(inertia::render(
        "Dashboard",
        props! {
            stats,
            due_soon,
            activity => inertia::defer(async move || activity_for(&feed_ids).await).group("feed"),
            if insights {
                insights => inertia::defer(async move || insights_for(&insight_ids).await)
                    .group("insights")
                    .rescue(),
            }
            pulse => inertia::lazy(async || pulse().await),
            tips => inertia::once(async || tips()).until(1.days()),
        },
    ))
}

async fn stats_for(user_id: i64, project_ids: &[i64]) -> laravel::Result<Stats> {
    let week_ago = laravel::now().minus(7.days()).timestamp();

    let (open, overdue, done_this_week) = task::try_join!(
        Task::query()
            .filter(Task::assignee_id.eq(user_id) & Task::open())
            .count(),
        Task::query()
            .filter(Task::assignee_id.eq(user_id) & Task::overdue())
            .count(),
        Task::query()
            .filter(Task::project_id.is_in(project_ids.to_vec()) & Task::completed_at.gt(week_ago))
            .count(),
    )?;

    Ok(Stats {
        projects: project_ids.len() as u64,
        open,
        overdue,
        done_this_week,
    })
}

async fn activity_for(project_ids: &[i64]) -> laravel::Result<Vec<serde_json::Value>> {
    let activities = Activity::query()
        .filter(
            Activity::subject
                .of::<Task>()
                .exists_where(Task::project_id.is_in(project_ids.to_vec()))
                | Activity::subject
                    .of::<Project>()
                    .exists_where(Project::id.is_in(project_ids.to_vec())),
        )
        .with((Activity::user, Activity::subject))
        .latest(Activity::created_at)
        .limit(15)
        .get()
        .await?;

    Ok(activities.iter().map(describe_activity).collect())
}

pub fn describe_activity(activity: &Activity) -> serde_json::Value {
    let (kind, title, url) = match &*activity.subject {
        Subject::Task(task) => ("task", task.title.clone(), format!("/tasks/{}", task.id)),
        Subject::Project(project) => ("project", project.name.clone(), format!("/projects/{}", project.slug)),
    };

    json!({
        "id": activity.id,
        "description": activity.description,
        "user": activity.user.as_ref().map(User::summary),
        "subject": { "kind": kind, "title": title, "url": url },
        "when": activity.created_at.for_humans(),
    })
}

async fn insights_for(project_ids: &[i64]) -> laravel::Result<serde_json::Value> {
    let ids = project_ids.to_vec();

    let counts = task::map(
        [
            TaskStatus::Todo,
            TaskStatus::InProgress,
            TaskStatus::Review,
            TaskStatus::Done,
        ],
        4,
        async |status| {
            let count = Task::query()
                .filter(Task::project_id.is_in(ids.clone()) & Task::status.eq(status))
                .count()
                .await?;

            Ok::<_, laravel::Error>(json!({ "status": status, "count": count }))
        },
    )
    .await?;

    let busiest = Project::query()
        .filter(Project::id.is_in(ids.clone()))
        .with_count(Project::open_tasks)
        .order_by(Project::open_tasks.count().desc())
        .limit(3)
        .get()
        .await?
        .into_iter()
        .map(|project| json!({ "name": project.name, "slug": project.slug, "open": project.open_tasks.count() }))
        .collect::<Vec<_>>();

    Ok(json!({ "by_status": counts, "busiest": busiest }))
}

async fn pulse() -> laravel::Result<serde_json::Value> {
    let sizes = queue::manager().sizes("database", "default").await.ok().flatten();

    Ok(json!({
        "server_time": laravel::now().format("%H:%M:%S"),
        "pending_jobs": sizes.as_ref().map(|sizes| sizes.pending),
        "running_jobs": sizes.as_ref().map(|sizes| sizes.reserved),
    }))
}

fn tips() -> Vec<&'static str> {
    vec![
        "Turn on Learning mode (top bar) to see which framework features power each panel.",
        "Move a task to Review to start a durable approval workflow.",
        "Open a project in two browsers: task changes appear live via broadcasting.",
        "Hover a link for 75ms: Inertia prefetches the next page.",
    ]
}
