use laravel::feature;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde_json::json;

use crate::features;
use crate::models::User;

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateFlag {
    #[validate(required, one_of("kanban_board", "dashboard_insights", "maintenance_banner"))]
    pub name: String,
    #[validate(required, one_of("me", "everyone"))]
    pub scope: String,
    pub active: bool,
}

pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let mine = user.features().all().await?;
    let banner = feature::active(features::maintenance_banner).await?;

    Ok(inertia::render(
        "Admin/Features",
        props! {
            mine,
            everyone => json!({ "maintenance_banner": banner }),
        },
    ))
}

/// Flips a flag by name, either for the signed-in admin or for every scope at once...
pub async fn update(
    Authenticated(user): Authenticated<User>,
    Valid(form): Valid<UpdateFlag>,
) -> laravel::Result<Redirect> {
    let flag = feature::find(&form.name).or_abort(404)?;

    match (form.scope.as_str(), form.active) {
        ("everyone", true) => feature::everyone().activate(flag).await?,
        ("everyone", false) => feature::everyone().deactivate(flag).await?,
        (_, true) => user.features().activate(flag).await?,
        (_, false) => user.features().deactivate(flag).await?,
    }

    inertia::flash(
        "toast",
        format!("{} is now {}.", form.name, if form.active { "on" } else { "off" }),
    )?;

    Ok(Redirect::back())
}
