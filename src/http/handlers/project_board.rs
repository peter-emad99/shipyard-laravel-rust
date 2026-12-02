use laravel::broadcast::Channel;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::events::TaskChanged;
use crate::models::{Project, ProjectPolicy, Task, User};

/// The Kanban board, behind the `kanban_board` feature flag (see `src/routes/web.rs`)...
pub async fn show(Authenticated(user): Authenticated<User>, project: Project) -> laravel::Result<Page> {
    user.authorize(ProjectPolicy::view, &project).await?;

    head::merge(Head::new().title(format!("{} · Board", project.name)));

    let project_id = project.id;
    let can_update = user.can(ProjectPolicy::update, &project).await?;

    Ok(inertia::render(
        "Projects/Board",
        props! {
            project,
            can_update,
            tasks => inertia::lazy(async move || {
                Task::query()
                    .filter(Task::project_id.eq(project_id))
                    .with(Task::assignee)
                    .order_by(Task::updated_at.desc())
                    .get()
                    .await
            })
            .live(inertia::on_channel::<TaskChanged>(Channel::private(format!("projects.{project_id}"))?)),
        },
    ))
}
