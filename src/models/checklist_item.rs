use laravel::model::{BelongsTo, model};

use crate::models::Task;

#[model]
pub struct ChecklistItem {
    pub id: i64,
    pub task_id: i64,
    pub title: String,
    #[default]
    pub done: bool,

    #[belongs_to]
    pub task: BelongsTo<Task>,
}
