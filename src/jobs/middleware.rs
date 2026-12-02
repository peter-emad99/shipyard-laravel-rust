use laravel::cache;
use laravel::prelude::*;
use laravel::queue::{Attempt, Next, middleware};
use laravel::rate_limit::{self, Limit};

/// Runs one job per key at a time. A second one goes back to the queue until the first is done...
#[middleware]
pub async fn without_overlapping(attempt: &Attempt, next: Next, key: String) -> laravel::Result<()> {
    let lock = cache::lock(&key, 2.minutes())?;

    if lock.get(async || next.run().await).await?.is_none() {
        attempt.release(5.seconds());
    }

    Ok(())
}

/// Sends a project at most 5 webhooks a second. The error puts the job back on the queue until
/// there is room...
#[middleware]
pub async fn webhook_rate_limit(next: Next, project_id: i64) -> laravel::Result<()> {
    rate_limit::attempt(&format!("webhooks:{project_id}"), Limit::per_second(5)).await??;

    next.run().await
}
