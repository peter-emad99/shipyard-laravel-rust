use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;

use crate::models::User;

/// An in-app notification, written by the `Inbox` notification channel...
#[model]
pub struct InboxItem {
    pub id: i64,
    pub user_id: i64,
    pub title: String,
    pub body: String,
    pub url: Option<String>,
    pub read_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub user: BelongsTo<User>,
}

impl InboxItem {
    pub async fn unread_count(user_id: i64) -> laravel::Result<u64> {
        InboxItem::query()
            .filter(InboxItem::user_id.eq(user_id) & InboxItem::read_at.is_null())
            .count()
            .await
    }
}
