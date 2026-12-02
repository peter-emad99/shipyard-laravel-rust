use laravel::inertia;
use laravel::model::create;
use laravel::prelude::*;
use laravel::time::civil::Date;
use laravel::validation::invalid;

use crate::events::TaskAssigned;
use crate::models::{Priority, Project, ProjectPolicy, Task, User};
use crate::support::ProjectArchived;

#[laravel::input(fills = Task)]
#[validate(authorize(ProjectPolicy::update, route("project")), form = "task")]
pub struct NewTask {
    #[validate(bail, required, max_length(160))]
    pub title: String,
    #[serde(default)]
    #[validate(max_length(5000))]
    pub body: String,
    pub priority: Priority,
    #[validate(today_or_after, label = "due date")]
    pub due_on: Option<Date>,
    #[validate(exists(User::id))]
    pub assignee_id: Option<i64>,
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    project: Project,
    Valid(input): Valid<NewTask>,
) -> laravel::Result<Redirect> {
    if project.is_archived() {
        return Err(ProjectArchived { name: project.name }.into());
    }

    if let Some(assignee_id) = input.assignee_id {
        let assignee = User::find_or_fail(assignee_id).await?;

        if project.role_of(&assignee).await?.is_none() {
            invalid!(assignee_id => "Assign the task to a project member.");
        }
    }

    let task = create!(Task {
        project: &project,
        creator: &user,
        ..input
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

    inertia::flash("toast", format!("Added “{}”.", task.title))?;

    Ok(Redirect::back())
}
