use laravel::auth::Auth;
use laravel::hash::Password;
use laravel::inertia;
use laravel::prelude::*;

use crate::models::User;

#[laravel::input]
#[validate(authenticated, form = "sessions")]
pub struct LogoutOtherDevices {
    #[validate(required, current_password)]
    pub password: Password,
}

/// Rehashes the password, which signs out every other session and remember-me cookie...
pub async fn destroy(auth: Auth<User>, Valid(form): Valid<LogoutOtherDevices>) -> laravel::Result<Redirect> {
    auth.update_password(&form.password).await?;

    inertia::flash("toast", "You're logged out on your other devices.")?;

    Ok(Redirect::back())
}
