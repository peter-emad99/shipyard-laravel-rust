use laravel::console::{Console, command};
use laravel::prelude::*;

use crate::models::Task;

/// List every overdue task, oldest due date first.
#[command("tasks:overdue")]
pub async fn overdue_tasks(
    /// Only show tasks overdue by at least this many days.
    #[arg(long, default_value_t = 0)]
    days: i64,
    console: &mut Console,
) -> laravel::Result<u8> {
    let cutoff = laravel::now().minus(days.days()).date();

    let tasks = Task::query()
        .filter(Task::open() & Task::due_on.lt(cutoff))
        .with((Task::project, Task::assignee))
        .order_by(Task::due_on)
        .get()
        .await?;

    if tasks.is_empty() {
        console.success("Nothing is overdue. 🎉");
        return Ok(0);
    }

    console.table(
        ["Task", "Project", "Assignee", "Due"],
        tasks.iter().map(|task| {
            [
                task.title.limit(40),
                task.project.name.clone(),
                task.assignee
                    .as_ref()
                    .map(|user| user.name.clone())
                    .unwrap_or_else(|| "—".into()),
                task.due_on.map(|date| date.to_string()).unwrap_or_default(),
            ]
        }),
    );

    console.warn(format!("{} overdue task(s).", tasks.len()));

    Ok(1)
}
