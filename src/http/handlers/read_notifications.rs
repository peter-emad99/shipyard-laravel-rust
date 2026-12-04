use laravel::model::update;
use laravel::prelude::*;

use crate::events::InboxUpdated;
use crate::models::{InboxItem, User};

pub async fn store(Authenticated(user): Authenticated<User>) -> laravel::Result<Redirect> {
    update!(InboxItem::query().filter(InboxItem::user_id.eq(user.id) & InboxItem::read_at.is_null()) {
        read_at: laravel::now(),
    })
    .await?;

    InboxUpdated::for_user(user.id).await?.dispatch().await?;

    Ok(Redirect::back())
}
