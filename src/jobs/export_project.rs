use laravel::mail::{self, Attachment};
use laravel::notification;
use laravel::prelude::*;
use laravel::queue::{IntoMiddleware, Queueable, callback, job};
use laravel::storage;
use laravel::stream::TryStreamExt;
use tracing::Instrument;

use crate::actions::export_progress::{self, ExportProgress};
use crate::jobs::middleware::without_overlapping;
use crate::mail::ExportReady;
use crate::models::{Project, Task, User};
use crate::notifications::InboxNotice;

/// The first job of the export chain (see `project_exports::store`): writes the CSV to `path`...
#[derive(Queueable)]
pub struct WriteExport {
    pub project_id: i64,
    pub user_id: i64,
    pub path: String,
}

#[job(queue = "exports", retry_for = 10.minutes(), max_errors = 3, backoff = 5.seconds(), timeout = 2.minutes())]
impl WriteExport {
    fn middleware(&self) -> impl IntoMiddleware {
        without_overlapping(format!("exports:{}", self.project_id))
    }

    async fn handle(self) -> laravel::Result<()> {
        let csv = self
            .csv()
            .instrument(tracing::info_span!("write_csv", project.id = self.project_id))
            .await?;

        storage::put(&self.path, csv).await?;

        export_progress::put(self.project_id, self.user_id, ExportProgress::Emailing).await
    }
}

/// Runs once the file is written...
#[derive(Queueable)]
pub struct EmailExport {
    pub project_id: i64,
    pub user_id: i64,
    pub path: String,
}

#[job(queue = "exports", tries = 3, backoff = [5.seconds(), 30.seconds()])]
impl EmailExport {
    async fn handle(self) -> laravel::Result<()> {
        let user = User::find_or_fail(self.user_id).await?;
        let project = Project::find_or_fail(self.project_id).await?;

        mail::to(&user)
            .send(ExportReady {
                name: user.name.clone(),
                project_name: project.name.clone(),
                csv: Attachment::from_storage(&self.path).name(format!("{}.csv", project.slug)),
            })
            .await?;

        notification::to(&user)
            .send(InboxNotice::new(
                "Your export is ready",
                format!("We emailed you a CSV of “{}”.", project.name),
                Some(route!(crate::http::handlers::projects::show, &project)?),
            ))
            .await?;

        export_progress::put(self.project_id, self.user_id, ExportProgress::Done).await
    }
}

/// Runs when either job has failed for good...
#[derive(Queueable)]
pub struct ExportFailed {
    pub project_id: i64,
    pub user_id: i64,
}

#[callback]
impl ExportFailed {
    async fn catch(self, error: &laravel::Error) -> laravel::Result<()> {
        export_progress::put(self.project_id, self.user_id, ExportProgress::Failed).await?;

        let user = User::find_or_fail(self.user_id).await?;

        notification::to(&user)
            .send(InboxNotice::new("Your export failed", error.to_string(), None))
            .await
    }
}

impl WriteExport {
    async fn csv(&self) -> laravel::Result<String> {
        let total = Task::query()
            .filter(Task::project_id.eq(self.project_id))
            .count()
            .await?;

        let mut written = 0;
        let mut tasks = Task::query()
            .filter(Task::project_id.eq(self.project_id))
            .with(Task::assignee)
            .lazy_by_id(500);

        let mut csv = String::from("id,title,status,priority,assignee,due_on,completed_at\n");

        while let Some(task) = tasks.try_next().await? {
            let assignee = task.assignee.as_ref().map(|user| user.name.as_str()).unwrap_or("");

            csv.push_str(&format!(
                "{},{},{:?},{:?},{},{},{}\n",
                task.id,
                escape(&task.title),
                task.status,
                task.priority,
                escape(assignee),
                task.due_on.map(|date| date.to_string()).unwrap_or_default(),
                task.completed_at.map(|at| at.to_string()).unwrap_or_default(),
            ));

            written += 1;

            if written % 100 == 0 {
                let percent = written * 100 / total.max(written);
                export_progress::put(self.project_id, self.user_id, ExportProgress::Writing { percent }).await?;
            }
        }

        Ok(csv)
    }
}

fn escape(value: &str) -> String {
    format!("\"{}\"", value.replace('"', "\"\""))
}
