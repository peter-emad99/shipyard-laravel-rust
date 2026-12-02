use laravel::inertia;
use laravel::model::joined;
use laravel::notification;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::http::handlers::projects;
use crate::listeners;
use crate::models::{MemberRole, Membership, Project, ProjectPolicy, User};
use crate::notifications::InboxNotice;

#[laravel::input]
#[validate(authorize(ProjectPolicy::manage, route("project")), form = "invite")]
pub struct Invitation {
    #[transform(lowercase)]
    #[validate(required, email, exists(User::email).message("Nobody with that email has signed up yet."))]
    pub email: String,
    pub role: MemberRole,
}

pub async fn store(project: Project, Valid(input): Valid<Invitation>) -> laravel::Result<Redirect> {
    let member = User::first_where(User::email.eq(&input.email)).await?.or_abort(404)?;

    if project.role_of(&member).await?.is_some() {
        invalid!(email => format!("{} is already a member.", member.name));
    }

    if input.role == MemberRole::Owner {
        invalid!(role => "A project has exactly one owner.");
    }

    project
        .members()
        .attach((&member, joined!(Membership { role: input.role })))
        .await?;

    listeners::record_project_change(&project, format!("added {} as {}", member.name, input.role.label())).await?;

    notification::to(&member)
        .send(InboxNotice::new(
            "You joined a project",
            format!("You're now a member of “{}”.", project.name),
            Some(route!(projects::show, &project)?),
        ))
        .await?;

    inertia::flash("toast", format!("{} joined the project.", member.name))?;

    Ok(Redirect::back())
}

pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    project: Project,
    Params((_, member_id)): Params<(String, i64)>,
) -> laravel::Result<Redirect> {
    user.authorize(ProjectPolicy::manage, &project).await?;

    laravel::abort_if(member_id == project.owner_id, 422)?;

    let member = User::find_or_fail(member_id).await?;

    project.members().detach([member_id]).await?;

    listeners::record_project_change(&project, format!("removed {}", member.name)).await?;

    inertia::flash("toast", "Member removed.")?;

    Ok(Redirect::back())
}
