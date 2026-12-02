use laravel::queue::{Queueable, job};

use crate::actions::project_stats;
use crate::events::ProjectStatsRefreshed;

/// Recomputes a project's cached stats and broadcasts the new numbers. Debounced, so a burst of
/// task edits does it once...
#[derive(Queueable)]
pub struct RefreshProjectStats {
    pub project_id: i64,
}

#[job(debounce_for = 5.seconds(), max_wait = 30.seconds())]
impl RefreshProjectStats {
    fn debounce_id(&self) -> i64 {
        self.project_id
    }

    async fn handle(self) -> laravel::Result<()> {
        ProjectStatsRefreshed {
            project_id: self.project_id,
            stats: project_stats::refresh(self.project_id).await?,
        }
        .dispatch()
        .await
    }
}
