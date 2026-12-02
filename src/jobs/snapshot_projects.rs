use laravel::db::{self, col, values};
use laravel::queue::{Queueable, job};
use laravel::time::civil::Date;

/// Scheduled every night: records each active project's open and done counts for the day. The
/// upsert makes a second run on the same day refresh the row instead of adding another...
#[derive(Queueable)]
pub struct SnapshotProjects;

#[derive(db::FromRow)]
struct Counts {
    project_id: i64,
    open_tasks: i64,
    done_tasks: i64,
}

#[job(tries = 3)]
impl SnapshotProjects {
    async fn handle(self) -> laravel::Result<()> {
        let today = laravel::now().date();

        let counts: Vec<Counts> = db::table("projects")
            .left_join("tasks", col("tasks.project_id").eq(col("projects.id")))
            .filter(col("projects.archived_at").is_null())
            .select((
                "projects.id as project_id",
                db::raw!("count(case when tasks.id is not null and tasks.completed_at is null then 1 end)")
                    .alias("open_tasks"),
                col("tasks.completed_at").count().alias("done_tasks"),
            ))
            .group_by(["projects.id"])
            .get()
            .await?;

        for chunk in counts.chunks(500) {
            upsert(today, chunk).await?;
        }

        Ok(())
    }
}

async fn upsert(day: Date, counts: &[Counts]) -> laravel::Result<()> {
    let rows: Vec<_> = counts
        .iter()
        .map(|row| {
            values! {
                project_id: row.project_id,
                day: day,
                open_tasks: row.open_tasks,
                done_tasks: row.done_tasks,
            }
        })
        .collect();

    db::table("project_snapshots")
        .upsert(rows, ["project_id", "day"], ["open_tasks", "done_tasks"])
        .await?;

    Ok(())
}
