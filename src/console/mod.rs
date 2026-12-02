mod api_tokens;
mod inspire;
mod overdue_tasks;
mod promote_user;

use laravel::schedule::{self, Schedule};

use crate::jobs::{SendDueReminders, SnapshotProjects};

#[schedule::tasks]
fn schedule(schedule: &mut Schedule) {
    schedule
        .job(SendDueReminders)
        .daily_at("08:00")
        .name("due-reminders")
        .on_one_runner();

    schedule
        .job(SnapshotProjects)
        .daily_at("23:55")
        .name("project-snapshots")
        .on_one_runner();

    schedule.command("tasks:overdue --quiet").hourly().without_overlapping();
    schedule.command("workflow:recover").every_five_minutes();
    schedule.command("workflow:prune").daily();
    schedule.command("queue:prune-batches --hours=48").daily();
    schedule.command("cache:prune").daily();
    schedule.command("inspire").hourly();
}
