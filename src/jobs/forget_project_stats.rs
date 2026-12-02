use laravel::cache;
use laravel::queue::{Queueable, job};

use crate::events::ProjectStatsCleared;

/// Clears a project's cached stats, then tells open pages to ask for fresh ones. Debounced, so a
/// burst of task edits does it once...
#[derive(Queueable)]
pub struct ForgetProjectStats {
    pub project_id: i64,
}

#[job(debounce_for = 5.seconds(), max_wait = 30.seconds())]
impl ForgetProjectStats {
    fn debounce_id(&self) -> i64 {
        self.project_id
    }

    async fn handle(self) -> laravel::Result<()> {
        cache::forget(&Self::key(self.project_id)).await?;

        ProjectStatsCleared {
            project_id: self.project_id,
        }
        .dispatch()
        .await
    }
}

impl ForgetProjectStats {
    pub fn key(project_id: i64) -> String {
        format!("projects:{project_id}:stats")
    }
}
