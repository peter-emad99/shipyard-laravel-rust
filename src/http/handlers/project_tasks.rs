use laravel::http::JsonStream;
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::time::civil::Date;
use laravel::validation::invalid;

use crate::actions;
use crate::events::TaskAssigned;
use crate::models::{Priority, Project, ProjectPolicy, Task, TaskStatus, User};
use crate::support::ProjectArchived;

#[laravel::input(fills = Task)]
#[validate(authorize(ProjectPolicy::update, route("project")), form = "task")]
pub struct NewTask {
    #[validate(bail, required, max_length(160))]
    pub title: String,
    #[fill(skip)]
    #[validate(max_length(5000))]
    pub body: Option<String>,
    #[fill(skip)]
    pub status: Option<TaskStatus>,
    pub priority: Priority,
    #[validate(today_or_after, label = "due date")]
    pub due_on: Option<Date>,
    #[validate(exists(User::id))]
    pub assignee_id: Option<i64>,
}

/// Every task as a JSON download. Rows go from the database to the browser one at a time, so the
/// list is never in memory as a whole...
pub async fn index(Authenticated(user): Authenticated<User>, project: Project) -> laravel::Result<Response> {
    user.authorize(ProjectPolicy::view, &project).await?;

    let tasks = Task::query()
        .filter(Task::project_id.eq(project.id))
        .order_by(Task::id)
        .cursor();

    Ok(JsonStream::try_new(tasks).key("tasks").into_response().with_header(
        "content-disposition",
        format!("attachment; filename=\"{}.json\"", project.slug),
    ))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    project: Project,
    Valid(input): Valid<NewTask>,
) -> laravel::Result<Redirect> {
    if project.is_archived() {
        return Err(ProjectArchived { name: project.name }.into());
    }

    if let Some(assignee_id) = input.assignee_id
        && !project.has_member(assignee_id).await?
    {
        invalid!(assignee_id => "Assign the task to a project member.");
    }

    let status = input.status.unwrap_or(TaskStatus::Todo);

    let mut task = create!(Task {
        project: &project,
        creator: &user,
        body: input.body.clone().unwrap_or_default(),
        ..&input
    })
    .await?;

    if let Some(assignee_id) = task.assignee_id {
        TaskAssigned {
            task_id: task.id,
            assignee_id,
            assigned_by: user.id,
        }
        .dispatch()
        .await?;
    }

    if status != TaskStatus::Todo {
        let assignee_id = task.assignee_id;

        update!(task { status }).await?;

        actions::tasks::changed(task, &user, TaskStatus::Todo, assignee_id).await?;
    }

    Ok(Redirect::back())
}
