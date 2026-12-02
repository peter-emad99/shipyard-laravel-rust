use laravel::inertia;
use laravel::model::update;
use laravel::prelude::*;
use laravel::time::Timestamp;

use crate::http::handlers::projects;
use crate::models::{Project, ProjectPolicy, User};

pub async fn store(Authenticated(user): Authenticated<User>, mut project: Project) -> laravel::Result<Redirect> {
    user.authorize(ProjectPolicy::manage, &project).await?;

    update!(project {
        archived_at: laravel::now()
    })
    .await?;

    inertia::flash("toast", format!("Archived “{}”.", project.name))?;

    Ok(redirect!(projects::index))
}

pub async fn destroy(Authenticated(user): Authenticated<User>, mut project: Project) -> laravel::Result<Redirect> {
    user.authorize(ProjectPolicy::manage, &project).await?;

    update!(project {
        archived_at: None::<Timestamp>
    })
    .await?;

    inertia::flash("toast", format!("Restored “{}”.", project.name))?;

    Ok(redirect!(projects::show, &project))
}
