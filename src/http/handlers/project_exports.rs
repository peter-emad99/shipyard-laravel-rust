use laravel::inertia;
use laravel::prelude::*;

use crate::jobs::ExportProject;
use crate::models::{Project, ProjectPolicy, User};

pub async fn store(Authenticated(user): Authenticated<User>, project: Project) -> laravel::Result<Redirect> {
    user.authorize(ProjectPolicy::view, &project).await?;

    ExportProject {
        project_id: project.id,
        user_id: user.id,
    }
    .dispatch()
    .await?;

    inertia::flash(
        "toast",
        "Export started. We'll email you the CSV and drop a note in your inbox.",
    )?;

    Ok(Redirect::back())
}
