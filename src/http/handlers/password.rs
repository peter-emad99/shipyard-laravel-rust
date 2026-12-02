use laravel::auth::Auth;
use laravel::hash::Password;
use laravel::inertia;
use laravel::prelude::*;

use crate::models::User;

#[laravel::input]
#[validate(authenticated, form = "password")]
pub struct UpdatePassword {
    #[validate(required, current_password)]
    pub current_password: Password,
    #[validate(required, password(min = 8), confirmed)]
    pub password: Password,
}

pub async fn update(auth: Auth<User>, Valid(form): Valid<UpdatePassword>) -> laravel::Result<Redirect> {
    auth.update_password(&form.password).await?;

    inertia::flash("toast", "Password updated.")?;

    Ok(Redirect::back())
}
