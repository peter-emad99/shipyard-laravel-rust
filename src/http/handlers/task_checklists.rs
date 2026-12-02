use laravel::db;
use laravel::prelude::*;

use crate::listeners;
use crate::models::{ChecklistItem, Task, TaskPolicy};

/// The whole list is sent on every change, so adding, ticking and removing are one request...
#[laravel::input]
#[validate(authorize(TaskPolicy::update, route("task")), form = "checklist")]
pub struct Checklist {
    #[validate(max_items(20))]
    pub items: Vec<ChecklistEntry>,
}

/// Errors are reported by position, such as `items.2.title`...
#[laravel::input]
pub struct ChecklistEntry {
    #[validate(required, max_length(120), label = "checklist item")]
    pub title: String,
    #[serde(default)]
    pub done: bool,
}

pub async fn update(task: Task, Valid(input): Valid<Checklist>) -> laravel::Result<Redirect> {
    db::transaction(async |_| {
        task.checklist().delete().await?;

        let items = input
            .items
            .iter()
            .map(|item| ChecklistItem::create().title(&item.title).done(item.done));

        task.checklist().create_many(items).await
    })
    .await?;

    listeners::record_checklist_change(&task).await?;

    Ok(Redirect::back())
}
