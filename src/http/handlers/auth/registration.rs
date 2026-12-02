use laravel::auth::{Auth, EmailVerification};
use laravel::hash::Password;
use laravel::inertia::{self, Page};
use laravel::model::create;
use laravel::prelude::*;

use crate::http::handlers::dashboard;
use crate::models::User;

#[laravel::input]
#[validate(anyone)]
pub struct Registration {
    #[validate(required, max_length(255))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(bail, required, email, unique(User::email))]
    pub email: String,
    #[validate(required, password(min = 8), confirmed)]
    pub password: Password,
    #[validate(accepted.message("Please accept the terms to continue."))]
    pub terms: bool,
}

pub async fn create() -> Page {
    inertia::render("auth/Register", ())
}

pub async fn store(
    auth: Auth<User>,
    verification: EmailVerification<User>,
    Valid(form): Valid<Registration>,
) -> laravel::Result<Redirect> {
    let user = create!(User {
        name: &form.name,
        email: &form.email,
        password: &form.password,
    })
    .await?;

    auth.login(&user).await?;

    verification.send_link(&user).await?;

    inertia::flash("toast", format!("Welcome to Shipyard, {}!", user.name))?;

    Ok(redirect!(dashboard::show))
}
