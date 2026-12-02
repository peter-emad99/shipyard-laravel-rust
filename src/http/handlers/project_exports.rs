use laravel::http::sse::EventStream;
use laravel::inertia;
use laravel::prelude::*;
use laravel::queue;
use laravel::task;

use crate::actions::export_progress::{self, ExportProgress};
use crate::jobs::{EmailExport, ExportFailed, WriteExport};
use crate::models::{Project, ProjectPolicy, User};

/// Twice a second, for ten minutes...
const MAX_CHECKS: u32 = 1200;

pub async fn store(Authenticated(user): Authenticated<User>, project: Project) -> laravel::Result<Redirect> {
    user.authorize(ProjectPolicy::view, &project).await?;

    let path = format!(
        "exports/{}-{}.csv",
        project.slug,
        laravel::now().timestamp().as_millisecond()
    );

    export_progress::put(project.id, user.id, ExportProgress::Writing { percent: 0 }).await?;

    queue::chain((
        WriteExport {
            project_id: project.id,
            user_id: user.id,
            path: path.clone(),
        },
        EmailExport {
            project_id: project.id,
            user_id: user.id,
            path,
        },
    ))
    .catch(ExportFailed {
        project_id: project.id,
        user_id: user.id,
    })
    .await?;

    inertia::flash(
        "toast",
        "Export started. We'll email you the CSV and drop a note in your inbox.",
    )?;

    Ok(Redirect::back())
}

/// Sends each change in your export's progress until it ends, without the browser asking again...
pub async fn show(Authenticated(user): Authenticated<User>, project: Project) -> laravel::Result<EventStream> {
    user.authorize(ProjectPolicy::view, &project).await?;

    Ok(EventStream::channel(async move |sender| {
        let mut sent = None;

        for _ in 0..MAX_CHECKS {
            let Some(progress) = export_progress::get(project.id, user.id).await? else {
                break;
            };

            if sent.replace(progress) != Some(progress) {
                sender.send(Json(progress)).await?;
            }

            if progress.is_finished() {
                break;
            }

            task::sleep(500.milliseconds()).await;
        }

        Ok(())
    }))
}
