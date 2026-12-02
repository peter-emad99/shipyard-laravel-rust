use laravel::inertia;
use laravel::prelude::*;
use laravel::queue;

use crate::jobs::{EmailExport, ExportFailed, WriteExport};
use crate::models::{Project, ProjectPolicy, User};

pub async fn store(Authenticated(user): Authenticated<User>, project: Project) -> laravel::Result<Redirect> {
    user.authorize(ProjectPolicy::view, &project).await?;

    let path = format!(
        "exports/{}-{}.csv",
        project.slug,
        laravel::now().timestamp().as_millisecond()
    );

    queue::chain((
        WriteExport {
            project_id: project.id,
            path: path.clone(),
        },
        EmailExport {
            project_id: project.id,
            user_id: user.id,
            path,
        },
    ))
    .catch(ExportFailed { user_id: user.id })
    .await?;

    inertia::flash(
        "toast",
        "Export started. We'll email you the CSV and drop a note in your inbox.",
    )?;

    Ok(Redirect::back())
}
