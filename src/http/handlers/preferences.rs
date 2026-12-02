use laravel::model::update;
use laravel::prelude::*;
use laravel::validation::Sometimes;

use crate::models::User;

/// Updates fields inside the `preferences` JSON column. Each field is optional, so the
/// Learning-mode switch can PATCH just `learning_mode`...
#[laravel::input]
#[validate(authenticated)]
pub struct UpdatePreferences {
    #[validate(one_of("system", "light", "dark"))]
    pub theme: Sometimes<String>,
    pub digest: Sometimes<bool>,
    pub learning_mode: Sometimes<bool>,
}

pub async fn update(
    Authenticated(mut user): Authenticated<User>,
    Valid(form): Valid<UpdatePreferences>,
) -> laravel::Result<Redirect> {
    let mut preferences = user.preferences.clone();

    if let Sometimes::Present(theme) = form.theme {
        preferences.theme = theme;
    }

    if let Sometimes::Present(digest) = form.digest {
        preferences.digest = digest;
    }

    if let Sometimes::Present(learning_mode) = form.learning_mode {
        preferences.learning_mode = learning_mode;
    }

    update!(user { preferences }).await?;

    Ok(Redirect::back())
}
