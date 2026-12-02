use laravel::http::client;
use laravel::queue::{Attempt, Queueable, job};
use serde_json::{Value, json};

use crate::config::services::Webhooks;
use crate::models::Project;

/// POSTs an event to the project's webhook URL, retrying with backoff when the receiver is down...
#[derive(Queueable)]
pub struct DeliverWebhook {
    pub project_id: i64,
    pub event: String,
    pub payload: Value,
}

#[job(queue = "webhooks", tries = 5, backoff = [10.seconds(), 1.minutes(), 5.minutes()])]
impl DeliverWebhook {
    async fn handle(self, attempt: &Attempt) -> laravel::Result<()> {
        let project = Project::find_or_fail(self.project_id).await?;

        let Some(url) = project.webhook_url.as_deref() else {
            attempt.delete();
            return Ok(());
        };

        let app_config = laravel::config();
        let config = app_config.section::<Webhooks>();
        let secret = project.webhook_secret.as_deref().cloned().unwrap_or_default();

        client::post(url)
            .header("user-agent", &config.user_agent)
            .header("x-shipyard-event", &self.event)
            .header("x-shipyard-secret", &secret)
            .header("x-shipyard-delivery", attempt.id().to_string())
            .timeout(config.timeout)
            .json(json!({ "event": self.event, "project": project.slug, "data": self.payload }))
            .ensure_successful()
            .await?;

        tracing::info!(project = project.id, event = %self.event, "webhook delivered");

        Ok(())
    }

    async fn failed(self, error: &laravel::Error) {
        tracing::warn!(project = self.project_id, %error, "webhook delivery gave up");
    }
}
