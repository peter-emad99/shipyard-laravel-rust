use laravel::cache;
use laravel::db::{self, col};
use laravel::prelude::*;
use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct ProjectStats {
    pub total: i64,
    pub done: i64,
    pub overdue: i64,
    pub progress: i64,
    pub computed_at: String,
}

pub fn key(project_id: i64) -> String {
    format!("projects:{project_id}:stats")
}

pub async fn cached(project_id: i64) -> laravel::Result<ProjectStats> {
    cache::remember(&key(project_id), 10.minutes(), async || compute(project_id).await).await
}

pub async fn refresh(project_id: i64) -> laravel::Result<ProjectStats> {
    let stats = compute(project_id).await?;

    cache::put(&key(project_id), &stats, 10.minutes()).await?;

    Ok(stats)
}

#[tracing::instrument]
async fn compute(project_id: i64) -> laravel::Result<ProjectStats> {
    let today = laravel::now().date();

    let (total, done, overdue): (i64, i64, i64) = db::table("tasks")
        .filter(col("project_id").eq(project_id))
        .select((
            col("*").count(),
            col("completed_at").count(),
            db::raw!("count(case when completed_at is null and due_on < {today} then 1 end)"),
        ))
        .sole()
        .await?;

    Ok(ProjectStats {
        total,
        done,
        overdue,
        progress: (done * 100).checked_div(total).unwrap_or(0),
        computed_at: laravel::now().format("%H:%M:%S").to_string(),
    })
}
