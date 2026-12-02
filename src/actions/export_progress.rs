use laravel::cache;
use laravel::prelude::*;
use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "state", rename_all = "snake_case")]
pub enum ExportProgress {
    Writing { percent: u64 },
    Emailing,
    Done,
    Failed,
}

impl ExportProgress {
    pub fn is_finished(self) -> bool {
        matches!(self, Self::Done | Self::Failed)
    }
}

/// The export jobs write this and `project_exports::show` streams it. They may run in different
/// processes, so it goes through the cache...
pub async fn put(project_id: i64, user_id: i64, progress: ExportProgress) -> laravel::Result<()> {
    cache::put(&key(project_id, user_id), &progress, 10.minutes()).await
}

pub async fn get(project_id: i64, user_id: i64) -> laravel::Result<Option<ExportProgress>> {
    cache::get(&key(project_id, user_id)).await
}

fn key(project_id: i64, user_id: i64) -> String {
    format!("exports:{project_id}:{user_id}:progress")
}
