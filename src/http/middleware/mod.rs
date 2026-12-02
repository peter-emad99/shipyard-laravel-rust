mod handle_inertia_requests;

use std::time::Instant;

use laravel::auth::Auth;
use laravel::http::{Next, middleware};
use laravel::prelude::*;

use crate::models::User;
use crate::support::actor;

pub use handle_inertia_requests::HandleInertiaRequests;

/// Adds a `Server-Timing` header so the browser's network panel shows how long Rust took...
#[middleware]
pub async fn add_server_timing(request: Request, next: Next) -> Response {
    let started = Instant::now();

    let response = next.run(request).await;

    response.with_header("server-timing", format!("app;dur={}", started.elapsed().as_millis()))
}

/// Lets only administrators through, answering everyone else with a 404...
#[middleware]
pub async fn ensure_admin(auth: Auth<User>, request: Request, next: Next) -> laravel::Result<Response> {
    let is_admin = auth.user().await?.is_some_and(|user| user.is_admin);

    laravel::abort_unless(is_admin, 404)?;

    Ok(next.run(request).await)
}

/// Remembers the signed-in user as the actor behind every change this request makes...
#[middleware]
pub async fn remember_actor(auth: Auth<User>, request: Request, next: Next) -> laravel::Result<Response> {
    if let Some(user) = auth.user().await? {
        actor::set(user.id);
    }

    Ok(next.run(request).await)
}
