use laravel::prelude::*;

use crate::mail::{DueSoon, Welcome};
use crate::models::User;
use crate::notifications::dashboard_url;

/// Debug-only routes that render a mailable in the browser (see `src/routes/web.rs`)...
pub async fn welcome(Authenticated(user): Authenticated<User>) -> laravel::Result<Welcome> {
    Ok(Welcome {
        name: user.name,
        action_url: dashboard_url()?,
    })
}

pub async fn due_soon(Authenticated(user): Authenticated<User>) -> laravel::Result<DueSoon> {
    Ok(DueSoon {
        name: user.name,
        titles: vec!["Ship the onboarding flow".into(), "Write release notes".into()],
        action_url: dashboard_url()?,
    })
}
