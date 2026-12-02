use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::models::{InboxItem, User};

/// The inbox, loaded page by page with Inertia's `<InfiniteScroll>`...
pub async fn index(Authenticated(user): Authenticated<User>) -> Page {
    let user_id = user.id;

    inertia::render(
        "Notifications/Index",
        props! {
            items => inertia::scroll_with(async move || {
                InboxItem::query()
                    .filter(InboxItem::user_id.eq(user_id))
                    .order_by(InboxItem::created_at.desc())
                    .order_by(InboxItem::id.desc())
                    .cursor_paginate(15)
                    .await
            }),
        },
    )
}
