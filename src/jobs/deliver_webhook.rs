use hmac::{Hmac, KeyInit, Mac};
use laravel::http::client;
use laravel::queue::{Attempt, IntoMiddleware, Queueable, job};
use serde_json::{Value, json};
use sha2::Sha256;

use crate::config::services::Webhooks;
use crate::jobs::middleware::webhook_rate_limit;
use crate::models::Project;

/// POSTs an event to the project's webhook URL, retrying with backoff when the receiver is down...
#[derive(Queueable)]
pub struct DeliverWebhook {
    pub project_id: i64,
    pub event: String,
    pub payload: Value,
}

#[job(queue = "webhooks", retry_for = 1.hours(), max_errors = 5, backoff = [10.seconds(), 1.minutes(), 5.minutes()])]
impl DeliverWebhook {
    fn middleware(&self) -> impl IntoMiddleware {
        webhook_rate_limit(self.project_id)
    }

    async fn handle(self, attempt: &Attempt) -> laravel::Result<()> {
        let project = Project::find_or_fail(self.project_id).await?;

        let Some(url) = project.webhook_url.as_deref() else {
            attempt.delete();
            return Ok(());
        };

        let app_config = laravel::config();
        let config = app_config.section::<Webhooks>();
        let body = json!({ "event": self.event, "project": project.slug, "data": self.payload }).to_string();
        let secret = project.webhook_secret.as_deref().cloned().unwrap_or_default();

        client::post(url)
            .header("user-agent", &config.user_agent)
            .header("x-shipyard-event", &self.event)
            .header("x-shipyard-signature", sign(&secret, &body))
            .header("x-shipyard-delivery", attempt.id().to_string())
            .timeout(config.timeout)
            .body(body, "application/json")
            .ensure_successful()
            .await?;

        tracing::info!(project = project.id, event = %self.event, "webhook delivered");

        Ok(())
    }

    async fn failed(self, error: &laravel::Error) {
        tracing::warn!(project = self.project_id, %error, "webhook delivery gave up");
    }
}

/// The receiver computes the same HMAC-SHA256 with its copy of the secret, which proves the body
/// came from here unchanged...
fn sign(secret: &str, body: &str) -> String {
    let mut mac = Hmac::<Sha256>::new_from_slice(secret.as_bytes()).expect("HMAC takes a key of any length");
    mac.update(body.as_bytes());

    format!("sha256={}", hex::encode(mac.finalize().into_bytes()))
}
