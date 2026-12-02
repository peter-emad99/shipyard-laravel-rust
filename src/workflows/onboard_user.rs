use laravel::mail;
use laravel::prelude::*;
use laravel::queue::Queueable;
use laravel::workflow::{Run, workflow};

use crate::mail::{GettingStartedTips, Welcome};
use crate::models::{Task, User};
use crate::notifications::dashboard_url;

/// A durable, multi-day onboarding sequence. Each `run.step` runs once and is replayed from the
/// workflow store, so the welcome email is never sent twice even if a worker restarts...
#[derive(Queueable)]
pub struct OnboardUser {
    pub user_id: i64,
}

#[workflow(name = "users.onboard")]
impl OnboardUser {
    async fn handle(self, run: &Run) -> laravel::Result<()> {
        run.step("send welcome email", self.send_welcome_email()).await?;

        run.sleep(2.days()).named("let them explore").await?;

        if run.step("count created tasks", self.count_created_tasks()).await? == 0 {
            run.step("send tips", self.send_tips()).await?;
        }

        Ok(())
    }
}

impl OnboardUser {
    async fn send_welcome_email(&self) -> laravel::Result<()> {
        let user = User::find_or_fail(self.user_id).await?;

        mail::to(&user)
            .send(Welcome {
                name: user.name.clone(),
                action_url: dashboard_url()?,
            })
            .await?;

        Ok(())
    }

    async fn count_created_tasks(&self) -> laravel::Result<u64> {
        Task::query().filter(Task::creator_id.eq(self.user_id)).count().await
    }

    async fn send_tips(&self) -> laravel::Result<()> {
        let user = User::find_or_fail(self.user_id).await?;

        mail::to(&user)
            .send(GettingStartedTips {
                name: user.name.clone(),
                action_url: dashboard_url()?,
            })
            .await?;

        Ok(())
    }
}
