use laravel::db;
use laravel::inertia;
use laravel::model::create;
use laravel::prelude::*;

use crate::http::handlers::tasks;
use crate::models::{ChecklistItem, Project, ProjectPolicy, Task, TaskStatus, User};
use crate::support::ProjectArchived;

/// A new task with the same fields and checklist, to do again from the start. Comments and files
/// stay with the original...
pub async fn store(Authenticated(user): Authenticated<User>, task: Task) -> laravel::Result<Redirect> {
    let project = Project::find_or_fail(task.project_id).await?;

    user.authorize(ProjectPolicy::update, &project).await?;

    if project.is_archived() {
        return Err(ProjectArchived { name: project.name }.into());
    }

    let copy = db::transaction(async |_| {
        let copy = create!(Task {
            creator: &user,
            title: format!("Copy of {}", task.title).limit(160),
            status: TaskStatus::Todo,
            ..task.replicate().except([Task::completed_at])
        })
        .await?;

        let checklist = task.checklist().order_by(ChecklistItem::id).get().await?;
        let items = checklist.iter().map(|item| ChecklistItem::create().title(&item.title));

        copy.checklist().create_many(items).await?;

        Ok(copy)
    })
    .await?;

    inertia::flash("toast", format!("Duplicated “{}”.", task.title))?;

    Ok(redirect!(tasks::show, &copy))
}
