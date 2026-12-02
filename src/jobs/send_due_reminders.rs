use laravel::notification;
use laravel::queue::{self, Batch, Queueable, callback, job};

use crate::models::{Task, User};
use crate::notifications::DueSoonNotice;

/// Scheduled every morning: fans out one reminder job per assignee with tasks due tomorrow...
#[derive(Queueable)]
pub struct SendDueReminders;

#[job]
impl SendDueReminders {
    async fn handle(self) -> laravel::Result<()> {
        let tomorrow = laravel::now().date().tomorrow()?;

        let mut assignee_ids: Vec<i64> = Task::query()
            .filter(Task::due_on_day(tomorrow) & Task::assignee_id.is_not_null())
            .pluck(Task::assignee_id)
            .await?
            .into_iter()
            .flatten()
            .collect();

        assignee_ids.sort_unstable();
        assignee_ids.dedup();

        if assignee_ids.is_empty() {
            return Ok(());
        }

        let jobs = assignee_ids.into_iter().map(|user_id| RemindAssignee { user_id });

        queue::batch(jobs)
            .name("Due reminders")
            .allow_failures()
            .finally(due_reminders_finished())
            .await?;

        Ok(())
    }
}

#[derive(Queueable)]
pub struct RemindAssignee {
    pub user_id: i64,
}

#[job(tries = 3)]
impl RemindAssignee {
    async fn handle(self) -> laravel::Result<()> {
        let user = User::find_or_fail(self.user_id).await?;
        let tomorrow = laravel::now().date().tomorrow()?;

        let titles = Task::query()
            .filter(Task::due_on_day(tomorrow) & Task::assignee_id.eq(user.id))
            .order_by(Task::title)
            .pluck(Task::title)
            .await?;

        if titles.is_empty() {
            return Ok(());
        }

        notification::to(&user).send(DueSoonNotice { titles }).await
    }
}

#[callback]
pub async fn due_reminders_finished(batch: &Batch) {
    tracing::info!(
        jobs = batch.total_jobs(),
        failed = batch.failed_jobs(),
        "due reminders sent"
    );
}
