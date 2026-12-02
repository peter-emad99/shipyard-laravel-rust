use laravel::inertia;
use laravel::model::update;
use laravel::prelude::*;

use crate::models::User;
use crate::services::ApiTokens;

/// Issues a new API token. The plain token is flashed once; only its hash is stored...
pub async fn store(Authenticated(mut user): Authenticated<User>) -> laravel::Result<Redirect> {
    let (token, hash) = ApiTokens::generate();

    update!(user { api_token: Some(hash) }).await?;

    inertia::flash("api_token", token)?;

    Ok(Redirect::back())
}

pub async fn destroy(Authenticated(mut user): Authenticated<User>) -> laravel::Result<Redirect> {
    update!(user {
        api_token: None::<String>
    })
    .await?;

    inertia::flash("toast", "API token revoked.")?;

    Ok(Redirect::back())
}
