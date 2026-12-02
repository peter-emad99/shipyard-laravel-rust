use std::collections::BTreeSet;

use laravel::http::client;
use laravel::model::{create, update};
use laravel::notification;
use laravel::prelude::*;
use laravel::queue::Queueable;
use laravel::task;
use laravel::workflow::{self, Run, Token, workflow};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

use crate::http::handlers::{task_approvals, tasks};
use crate::models::{Comment, Project, Task, TaskStatus, User};
use crate::notifications::{InboxNotice, ReviewRequestedNotice};
use crate::support::actor;

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "decision", rename_all = "snake_case")]
pub enum ReviewDecision {
    Approved { reviewer_id: i64 },
    ChangesRequested { reviewer_id: i64, note: String },
}

/// The inbox the workflow reads, and the handlers send votes to...
pub fn decision(task_id: i64) -> Token<ReviewDecision> {
    Token::new(format!("tasks.{task_id}.review"))
}

/// What an outside system POSTs to the webhook URL, such as `{"passed": true}`. Any JSON is let in,
/// so a body we don't understand can't fail the run...
pub fn checks(task_id: i64) -> Token<Value> {
    Token::new(format!("tasks.{task_id}.checks"))
}

/// Started when a task moves to Review. It can wait for outside checks first, then for reviewers:
/// two approvals finish the task (one, if there's only one reviewer), and one request for changes
/// sends it back. While it waits, it holds no worker...
#[derive(Queueable)]
pub struct ReviewTask {
    pub task_id: i64,
}

#[workflow(name = "tasks.review")]
impl ReviewTask {
    async fn handle(self, run: &Run) -> laravel::Result<()> {
        if run.step("request checks", self.request_checks()).await? {
            let result = run.wait_for(checks(self.task_id)).timeout(1.hours()).await?;

            if result.is_some_and(|result| result["passed"] == false) {
                return run.step("send it back after checks", self.fail_checks()).await;
            }
        }

        let (needed, ()) = task::try_join!(
            run.step("count the reviewers", self.approvals_needed()),
            run.step("ask the reviewers", self.ask_reviewers()),
        )?;

        let mut votes = run.inbox_for(decision(self.task_id));
        let mut approvers = BTreeSet::new();

        while let Some(vote) = votes.next().timeout(3.days()).await? {
            match vote {
                ReviewDecision::ChangesRequested { reviewer_id, note } => {
                    return run
                        .step("send it back", self.send_back(reviewer_id, note.clone()))
                        .await;
                }
                // A reviewer who approves twice still counts once...
                ReviewDecision::Approved { reviewer_id } if approvers.insert(reviewer_id) => {
                    let count = approvers.len();

                    run.step(
                        format!("record approval {count}"),
                        self.record_approval(reviewer_id, count, needed),
                    )
                    .await?;

                    if count >= needed {
                        return run.step("complete the task", self.complete(reviewer_id)).await;
                    }
                }
                ReviewDecision::Approved { .. } => {}
            }
        }

        run.step("remind the assignee", self.expire()).await
    }
}

impl ReviewTask {
    /// Sends the project's webhook a URL to POST the result to, and says whether to wait for it...
    async fn request_checks(&self) -> laravel::Result<bool> {
        let (task, project) = self.task_and_project().await?;

        let Some(url) = project.webhook_url.as_deref().filter(|_| project.wait_for_checks) else {
            return Ok(false);
        };

        client::post(url)
            .header("x-shipyard-event", "review.checks")
            .timeout(10.seconds())
            .json(json!({
                "event": "review.checks",
                "task": { "id": task.id, "title": task.title },
                "callback_url": workflow::webhook_url(checks(task.id))?.to_string(),
            }))
            .ensure_successful()
            .await?;

        Ok(true)
    }

    async fn approvals_needed(&self) -> laravel::Result<usize> {
        let (task, project) = self.task_and_project().await?;

        Ok(task.reviewers(&project).await?.len().clamp(1, 2))
    }

    async fn ask_reviewers(&self) -> laravel::Result<()> {
        let (task, project) = self.task_and_project().await?;

        for reviewer in task.reviewers(&project).await? {
            let approval = ReviewDecision::Approved {
                reviewer_id: reviewer.id,
            };
            let approve_url = workflow::resume_url(decision(task.id), approval)?
                .expires(3.days())
                .respond(task_approvals::show, (task.id, reviewer.id))?;

            notification::to(&reviewer)
                .send(ReviewRequestedNotice {
                    task_title: task.title.clone(),
                    url: route!(tasks::show, &task)?,
                    approve_url: approve_url.to_string(),
                })
                .await?;
        }

        Ok(())
    }

    async fn record_approval(&self, reviewer_id: i64, count: usize, needed: usize) -> laravel::Result<()> {
        self.comment(reviewer_id, format!("✅ Approved ({count} of {needed})."))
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

        Ok(())
    }

    async fn send_back(&self, reviewer_id: i64, note: String) -> laravel::Result<()> {
        actor::set(reviewer_id);

        let mut task = Task::find_or_fail(self.task_id).await?;

        update!(task {
            status: TaskStatus::InProgress
        })
        .await?;

        self.comment(reviewer_id, format!("🔁 Changes requested: {note}")).await
    }

    async fn fail_checks(&self) -> laravel::Result<()> {
        let (_, project) = self.task_and_project().await?;

        self.send_back(project.owner_id, "the project’s checks failed.".into())
            .await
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
                format!(
                    "Nobody reviewed “{}” within three days. Nudge the reviewers?",
                    task.title
                ),
                Some(route!(tasks::show, &task)?),
            ))
            .await
    }

    async fn comment(&self, user_id: i64, body: String) -> laravel::Result<()> {
        create!(Comment {
            task_id: self.task_id,
            user_id,
            body
        })
        .await?;

        Ok(())
    }

    async fn task_and_project(&self) -> laravel::Result<(Task, Project)> {
        let task = Task::find_or_fail(self.task_id).await?;
        let project = Project::find_or_fail(task.project_id).await?;

        Ok((task, project))
    }
}
