use laravel::model::{create, update};
use laravel::notification;
use laravel::prelude::*;
use laravel::queue::Queueable;
use laravel::workflow::{Run, Token, workflow};
use serde::{Deserialize, Serialize};

use crate::http::handlers::tasks;
use crate::models::{Comment, Project, Task, TaskStatus, User};
use crate::notifications::{InboxNotice, ReviewRequestedNotice};
use crate::support::actor;

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "decision", rename_all = "snake_case")]
pub enum ReviewDecision {
    Approved { reviewer_id: i64 },
    ChangesRequested { reviewer_id: i64, note: String },
}

/// The token the workflow waits on, and the handler resumes with a decision...
pub fn decision(task_id: i64) -> Token<ReviewDecision> {
    Token::new(format!("tasks.{task_id}.review"))
}

/// Started when a task moves to Review. It asks the project owner for a decision, then
/// suspends (without holding a worker) until the owner decides or three days pass...
#[derive(Queueable)]
pub struct ReviewTask {
    pub task_id: i64,
}

#[workflow(name = "tasks.review")]
impl ReviewTask {
    async fn handle(self, run: &Run) -> laravel::Result<()> {
        run.step("ask the owner", self.ask_owner()).await?;

        let outcome = run.wait_for(decision(self.task_id)).timeout(3.days()).await?;

        match outcome {
            Some(ReviewDecision::Approved { reviewer_id }) => {
                run.step("complete the task", self.complete(reviewer_id)).await
            }
            Some(ReviewDecision::ChangesRequested { reviewer_id, note }) => {
                run.step("send it back", self.send_back(reviewer_id, note.clone()))
                    .await
            }
            None => run.step("remind the assignee", self.expire()).await,
        }
    }
}

impl ReviewTask {
    async fn ask_owner(&self) -> laravel::Result<()> {
        let task = Task::find_or_fail(self.task_id).await?;
        let project = Project::find_or_fail(task.project_id).await?;
        let owner = User::find_or_fail(project.owner_id).await?;

        notification::to(&owner)
            .send(ReviewRequestedNotice {
                task_title: task.title.clone(),
                url: route!(tasks::show, &task)?,
            })
            .await
    }

    async fn complete(&self, reviewer_id: i64) -> laravel::Result<()> {
        actor::set(reviewer_id);

        let mut task = Task::find_or_fail(self.task_id).await?;

        update!(task {
            status: TaskStatus::Done,
            completed_at: laravel::now()
        })
        .await?;

        create!(Comment {
            task_id: task.id,
            user_id: reviewer_id,
            body: "✅ Approved."
        })
        .await?;

        Ok(())
    }

    async fn send_back(&self, reviewer_id: i64, note: String) -> laravel::Result<()> {
        actor::set(reviewer_id);

        let mut task = Task::find_or_fail(self.task_id).await?;

        update!(task {
            status: TaskStatus::InProgress
        })
        .await?;

        create!(Comment {
            task_id: task.id,
            user_id: reviewer_id,
            body: format!("🔁 Changes requested: {note}"),
        })
        .await?;

        Ok(())
    }

    async fn expire(&self) -> laravel::Result<()> {
        let task = Task::find_or_fail(self.task_id).await?;

        let Some(assignee_id) = task.assignee_id else {
            return Ok(());
        };

        let assignee = User::find_or_fail(assignee_id).await?;

        notification::to(&assignee)
            .send(InboxNotice::new(
                "Review timed out",
                format!("Nobody reviewed “{}” within three days. Nudge the owner?", task.title),
                Some(route!(tasks::show, &task)?),
            ))
            .await
    }
}
