use laravel::broadcast::Channel;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::model::update;
use laravel::prelude::*;
use laravel::time::civil::Date;
use laravel::validation::Sometimes;
use laravel::workflow;
use serde::Serialize;
use serde_json::json;

use crate::actions;
use crate::events::TaskChanged;
use crate::http::handlers::projects;
use crate::models::{Comment, Priority, Project, Task, TaskPolicy, TaskStatus, User};
use crate::workflows::decision;

#[laravel::query]
#[derive(Serialize)]
pub struct TaskFilters {
    #[default]
    #[validate(max_length(100))]
    pub q: String,
    pub status: Option<TaskStatus>,
    pub priority: Option<Priority>,
    #[default = "assigned".to_string()]
    #[validate(one_of("assigned", "created", "all"))]
    pub scope: String,
}

/// A PATCH body: every field is optional, so the board can send just `status`, and the edit
/// form can clear the due date by sending `null`...
#[laravel::input(fills = Task)]
#[validate(authorize(TaskPolicy::update, route("task")))]
pub struct EditTask {
    #[validate(required, max_length(160))]
    pub title: Sometimes<String>,
    #[validate(max_length(5000))]
    pub body: Sometimes<String>,
    pub status: Sometimes<TaskStatus>,
    pub priority: Sometimes<Priority>,
    pub due_on: Sometimes<Option<Date>>,
    #[validate(exists(User::id))]
    pub assignee_id: Sometimes<Option<i64>>,
}

pub async fn index(
    Authenticated(user): Authenticated<User>,
    Query(filters): Query<TaskFilters>,
) -> laravel::Result<Page> {
    let project_ids = user.projects().query().pluck(Project::id).await?;

    let tasks = if filters.q.is_empty() {
        Task::query()
            .filter(Task::project_id.is_in(project_ids))
            .filter(match filters.scope.as_str() {
                "assigned" => Some(Task::assignee_id.eq(user.id)),
                "created" => Some(Task::creator_id.eq(user.id)),
                _ => None,
            })
            .filter(filters.status.map(|status| Task::status.eq(status)))
            .filter(filters.priority.map(|priority| Task::priority.eq(priority)))
            .with((Task::project, Task::assignee))
            .order_by(Task::completed_at)
            .order_by(Task::due_on)
            .order_by(Task::id.desc())
            .paginate(12)
            .await?
    } else {
        Task::search(&filters.q)
            .filter(Task::project_id.is_in(project_ids))
            .with((Task::project, Task::assignee))
            .paginate(12)
            .await?
    }
    .appends(&filters);

    head::merge(Head::new().title("Tasks"));

    Ok(inertia::render("Tasks/Index", props! { tasks, filters }))
}

pub async fn show(Authenticated(user): Authenticated<User>, task: Task) -> laravel::Result<Page> {
    user.authorize(TaskPolicy::view, &task).await?;

    let task = Task::query()
        .with((Task::project, Task::creator, Task::assignee))
        .with(Task::attachments.with(crate::models::Attachment::user))
        .find_or_fail(task.id)
        .await?;

    head::merge(Head::new().title(&task.title));

    let task_id = task.id;
    let channel = Channel::private(format!("projects.{}", task.project_id))?;
    let review_pending = workflow::waiting_for(decision(task.id)).await?.is_some();

    let can = json!({
        "update": user.can(TaskPolicy::update, &task).await?,
        "delete": user.can(TaskPolicy::delete, &task).await?,
        "review": user.can(TaskPolicy::review, &task).await?,
    });

    let members = task
        .project
        .members()
        .query()
        .order_by(User::name)
        .get()
        .await?
        .iter()
        .map(User::summary)
        .collect::<Vec<_>>();

    Ok(inertia::render(
        "Tasks/Show",
        props! {
            task,
            can,
            members,
            review_pending,
            me => user.summary(),
            comments => inertia::lazy(async move || {
                let comments = Comment::query()
                    .filter(Comment::task_id.eq(task_id))
                    .with(Comment::user)
                    .order_by(Comment::created_at)
                    .get()
                    .await?;

                Ok::<_, laravel::Error>(
                    comments
                        .iter()
                        .map(|comment| {
                            json!({
                                "id": comment.id,
                                "body": comment.body,
                                "user": comment.user.summary(),
                                "when": comment.created_at.for_humans(),
                            })
                        })
                        .collect::<Vec<_>>(),
                )
            })
            .live(inertia::on_channel::<TaskChanged>(channel)),
        },
    ))
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut task: Task,
    Valid(input): Valid<EditTask>,
) -> laravel::Result<Redirect> {
    let previous_status = task.status;
    let previous_assignee = task.assignee_id;

    update!(task { ..input }).await?;

    actions::tasks::changed(task, &user, previous_status, previous_assignee).await?;

    Ok(Redirect::back())
}

pub async fn destroy(Authenticated(user): Authenticated<User>, task: Task) -> laravel::Result<Redirect> {
    user.authorize(TaskPolicy::delete, &task).await?;

    let project = Project::find_or_fail(task.project_id).await?;

    let title = task.title.clone();

    task.delete().await?;

    inertia::flash("toast", format!("Deleted “{title}”."))?;

    Ok(redirect!(projects::show, &project))
}
