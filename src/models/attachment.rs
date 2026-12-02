use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;

use crate::models::{Task, User};

#[model]
pub struct Attachment {
    pub id: i64,
    pub task_id: i64,
    pub user_id: i64,
    pub name: String,
    #[serde(skip)]
    pub path: String,
    pub size: i64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub task: BelongsTo<Task>,
    #[belongs_to]
    pub user: BelongsTo<User>,
}
