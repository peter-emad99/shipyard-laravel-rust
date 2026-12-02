use laravel::config::Section;
use laravel::time::ExactDuration;

#[derive(Debug, Clone, Section)]
pub struct Sentry {
    #[env("SENTRY_DSN")]
    pub dsn: Option<String>,
}

/// How Shipyard calls the webhooks that project owners configure...
#[derive(Debug, Clone, Section)]
pub struct Webhooks {
    #[env("WEBHOOK_TIMEOUT", seconds, default = 5)]
    pub timeout: ExactDuration,

    #[env("WEBHOOK_USER_AGENT", default = "Shipyard-Webhooks/1.0")]
    pub user_agent: String,
}
