use laravel::prelude::*;

use crate::models::{User, UserSummary};

pub async fn show(Authenticated(user): Authenticated<User>) -> Json<UserSummary> {
    Json(user.summary())
}
