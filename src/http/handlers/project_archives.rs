use laravel::inertia;
use laravel::model::update;
use laravel::prelude::*;
use laravel::time::Timestamp;

use crate::http::handlers::projects;
use crate::models::{Activity, Project, ProjectPolicy, User};

pub async fn store(Authenticated(user): Authenticated<User>, mut project: Project) -> laravel::Result<Redirect> {
    user.authorize(ProjectPolicy::manage, &project).await?;

    update!(project {
        archived_at: laravel::now()
    })
    .await?;

    Activity::record_for_project(&project, Some(user.id), "archived the project").await?;

    inertia::flash("toast", format!("Archived “{}”.", project.name))?;

    Ok(redirect!(projects::index))
}

pub async fn destroy(Authenticated(user): Authenticated<User>, mut project: Project) -> laravel::Result<Redirect> {
    user.authorize(ProjectPolicy::manage, &project).await?;

    update!(project {
        archived_at: None::<Timestamp>
    })
    .await?;

    Activity::record_for_project(&project, Some(user.id), "restored the project").await?;

    inertia::flash("toast", format!("Restored “{}”.", project.name))?;

    Ok(redirect!(projects::show, &project))
}
