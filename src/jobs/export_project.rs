use laravel::cache;
use laravel::mail::{self, Attachment};
use laravel::notification;
use laravel::prelude::*;
use laravel::queue::{Queueable, job};
use laravel::storage;
use laravel::stream::TryStreamExt;

use crate::mail::ExportReady;
use crate::models::{Project, Task, User};
use crate::notifications::InboxNotice;

/// Builds a CSV of a project's tasks, stores it, and emails it to whoever asked for it...
#[derive(Queueable)]
pub struct ExportProject {
    pub project_id: i64,
    pub user_id: i64,
}

#[job(queue = "exports", tries = 3, backoff = [5.seconds(), 30.seconds()], timeout = 2.minutes())]
impl ExportProject {
    async fn handle(self) -> laravel::Result<()> {
        let lock = cache::lock(&format!("exports:{}", self.project_id), 2.minutes())?;

        let path: Option<String> = lock.get(async || self.write_csv().await).await?;

        let Some(path) = path else {
            tracing::info!(project = self.project_id, "an export is already running");
            return Ok(());
        };

        let user = User::find_or_fail(self.user_id).await?;
        let project = Project::find_or_fail(self.project_id).await?;

        mail::to(&user)
            .send(ExportReady {
                name: user.name.clone(),
                project_name: project.name.clone(),
                csv: Attachment::from_storage(&path).name(format!("{}.csv", project.slug)),
            })
            .await?;

        notification::to(&user)
            .send(InboxNotice::new(
                "Your export is ready",
                format!("We emailed you a CSV of “{}”.", project.name),
                Some(route!(crate::http::handlers::projects::show, &project)?),
            ))
            .await
    }

    async fn failed(self, error: &laravel::Error) -> laravel::Result<()> {
        let user = User::find_or_fail(self.user_id).await?;

        notification::to(&user)
            .send(InboxNotice::new("Your export failed", error.to_string(), None))
            .await
    }
}

impl ExportProject {
    async fn write_csv(&self) -> laravel::Result<String> {
        let project = Project::find_or_fail(self.project_id).await?;

        let mut tasks = Task::query()
            .filter(Task::project_id.eq(project.id))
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
        }

        let path = format!(
            "exports/{}-{}.csv",
            project.slug,
            laravel::now().timestamp().as_second()
        );

        storage::put(&path, csv).await?;

        Ok(path)
    }
}

fn escape(value: &str) -> String {
    format!("\"{}\"", value.replace('"', "\"\""))
}
