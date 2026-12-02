use laravel::db::{self, Builder, col};
use laravel::prelude::*;
use laravel::time::civil::Date;
use serde::Serialize;

use crate::models::{Priority, TaskStatus};

const THROUGHPUT_DAYS: i64 = 14;
const STALE_AFTER_DAYS: i64 = 7;

#[derive(db::FromRow, Serialize)]
pub struct LeaderboardRow {
    pub id: i64,
    pub name: String,
    pub completed: i64,
    pub open: i64,
    pub position: i64,
}

/// Who finished the most in the last 30 days: a join, conditional counts, `having`, and a window
/// function over the grouped rows...
pub async fn leaderboard(project_ids: Builder) -> laravel::Result<Vec<LeaderboardRow>> {
    let since = laravel::now().minus(30.days()).timestamp();
    let completed = db::raw!("count(case when tasks.completed_at >= {since} then 1 end)");

    db::table("tasks")
        .join("users", col("users.id").eq(col("tasks.assignee_id")))
        .filter(col("tasks.project_id").is_in(project_ids))
        .select((
            "users.id",
            "users.name",
            completed.clone().alias("completed"),
            db::raw!("count(case when tasks.completed_at is null then 1 end)").alias("open"),
            db::raw!("rank() over (order by count(case when tasks.completed_at >= {since} then 1 end) desc)")
                .alias("position"),
        ))
        .group_by(["users.id", "users.name"])
        .having(db::expr(completed).gt(0))
        .order_by("position")
        .order_by("users.name")
        .limit(5)
        .get()
        .await
}

#[derive(db::FromRow, Serialize)]
pub struct ThroughputRow {
    pub day: Date,
    pub completed: i64,
    pub running_total: i64,
}

/// Tasks finished per day: the inner query groups by date, and the outer one queries it as a
/// derived table to add a running total. Days with nothing finished have no row...
pub async fn throughput(project_ids: Builder) -> laravel::Result<Vec<ThroughputRow>> {
    let daily = db::table("tasks")
        .filter(col("project_id").is_in(project_ids))
        .filter(col("completed_at").date().ge(throughput_start()))
        .select((
            col("completed_at").date().alias("day"),
            col("*").count().alias("completed"),
        ))
        .group_by([col("completed_at").date()]);

    db::table(db::sub(daily, "daily"))
        .select(("day", "completed"))
        .add_select([db::raw!("sum(completed) over (order by day)").alias("running_total")])
        .order_by("day")
        .get()
        .await
}

/// [`throughput`] with a row for every day, so a chart doesn't skip the quiet ones...
pub async fn daily_throughput(project_ids: Builder) -> laravel::Result<Vec<ThroughputRow>> {
    let mut rows = throughput(project_ids).await?.into_iter().peekable();
    let start = throughput_start();
    let mut running_total = 0;

    Ok((0..THROUGHPUT_DAYS)
        .map(|offset| start.plus(offset.days()))
        .map(|day| {
            let completed = match rows.next_if(|row| row.day == day) {
                Some(row) => {
                    running_total = row.running_total;
                    row.completed
                }
                None => 0,
            };

            ThroughputRow {
                day,
                completed,
                running_total,
            }
        })
        .collect())
}

fn throughput_start() -> Date {
    laravel::now().date().minus((THROUGHPUT_DAYS - 1).days())
}

#[derive(db::FromRow)]
pub struct LatestActivityRow {
    pub name: String,
    pub slug: String,
    pub color: String,
    pub description: Option<String>,
    pub user_name: Option<String>,
    pub happened_at: Option<laravel::time::Timestamp>,
}

/// Each project's newest activity. An activity belongs to a project directly or through one of its
/// tasks, so a union collects both kinds, a grouped subquery keeps the newest, and left joins keep
/// the projects that have none...
pub async fn latest_activity(project_ids: Builder) -> laravel::Result<Vec<LatestActivityRow>> {
    let on_projects = db::table("activities")
        .filter(col("subject_type").eq("project") & col("subject_id").is_in(project_ids.clone()))
        .select(["subject_id as project_id", "id as activity_id"]);

    let on_tasks = db::table("activities")
        .join(
            "tasks",
            col("tasks.id").eq(col("activities.subject_id")) & col("activities.subject_type").eq("task"),
        )
        .filter(col("tasks.project_id").is_in(project_ids.clone()))
        .select(["tasks.project_id as project_id", "activities.id as activity_id"]);

    let latest = db::table(db::sub(db::union_all([on_projects, on_tasks]), "entries"))
        .select(("project_id", col("activity_id").max().alias("activity_id")))
        .group_by(["project_id"]);

    db::table("projects")
        .left_join(
            db::sub(latest, "latest"),
            col("latest.project_id").eq(col("projects.id")),
        )
        .left_join("activities", col("activities.id").eq(col("latest.activity_id")))
        .left_join("users", col("users.id").eq(col("activities.user_id")))
        .filter(col("projects.id").is_in(project_ids))
        .select([
            "projects.name",
            "projects.slug",
            "projects.color",
            "activities.description",
            "users.name as user_name",
            "activities.created_at as happened_at",
        ])
        .order_by(col("latest.activity_id").desc())
        .limit(8)
        .get()
        .await
}

#[derive(db::FromRow, Serialize)]
pub struct AttentionRow {
    pub id: i64,
    pub title: String,
    pub priority: Priority,
    pub due_on: Option<Date>,
    pub project: String,
    pub reason: String,
}

/// Overdue tasks, then tasks in progress that nobody has touched for a week: two queries that
/// share a base, combined with a union...
pub async fn needs_attention(project_ids: Builder) -> laravel::Result<Vec<AttentionRow>> {
    let today = laravel::now().date();
    let stale_since = laravel::now().minus(STALE_AFTER_DAYS.days()).timestamp();
    let is_overdue = col("tasks.due_on").is_not_null() & col("tasks.due_on").lt(today);

    let open_tasks = db::table("tasks")
        .join("projects", col("projects.id").eq(col("tasks.project_id")))
        .filter(col("tasks.project_id").is_in(project_ids) & col("tasks.completed_at").is_null())
        .select([
            "tasks.id",
            "tasks.title",
            "tasks.priority",
            "tasks.due_on",
            "projects.name as project",
        ]);

    let overdue = open_tasks
        .clone()
        .add_select([db::raw!("'overdue'").alias("reason")])
        .filter(is_overdue.clone());

    let stale = open_tasks
        .add_select([db::raw!("'stale'").alias("reason")])
        .filter(col("tasks.status").eq(TaskStatus::InProgress) & col("tasks.updated_at").lt(stale_since))
        .filter(!is_overdue);

    db::union_all([overdue, stale])
        .order_by("reason")
        .order_by("due_on")
        .order_by("id")
        .limit(8)
        .get()
        .await
}

#[derive(db::FromRow, Serialize)]
pub struct TrendRow {
    pub day: Date,
    pub open: i64,
    pub done: i64,
}

/// Open and done totals per day for the last 30 days, from the snapshots `SnapshotProjects` takes...
pub async fn trend(project_ids: Builder) -> laravel::Result<Vec<TrendRow>> {
    let start = laravel::now().date().minus(29.days());

    db::table("project_snapshots")
        .filter(col("project_id").is_in(project_ids) & col("day").ge(start))
        .select((
            "day",
            col("open_tasks").sum().alias("open"),
            col("done_tasks").sum().alias("done"),
        ))
        .group_by(["day"])
        .order_by("day")
        .get()
        .await
}

#[derive(db::FromRow, Serialize)]
pub struct WorkloadRow {
    pub day: Date,
    pub due: i64,
}

/// Open tasks due on each of the next 14 days. The query builder has no CTE methods, so this is
/// raw SQL: a recursive CTE generates the days, and the other two read like named steps. The
/// date arithmetic is SQLite's...
pub async fn workload(user_id: i64) -> laravel::Result<Vec<WorkloadRow>> {
    let today = laravel::now().date();
    let last = today.plus(13.days());

    db::query!(
        "WITH RECURSIVE days (day) AS (
            SELECT date({today})
            UNION ALL
            SELECT date(day, '+1 day') FROM days WHERE day < date({last})
        ),
        my_projects AS (
            SELECT projects.id FROM projects
            JOIN project_user ON project_user.project_id = projects.id
            WHERE project_user.user_id = {user_id} AND projects.archived_at IS NULL
        ),
        due_tasks AS (
            SELECT due_on, count(*) AS due FROM tasks
            WHERE completed_at IS NULL AND project_id IN (SELECT id FROM my_projects)
            GROUP BY due_on
        )
        SELECT days.day, coalesce(due_tasks.due, 0) AS due
        FROM days LEFT JOIN due_tasks ON due_tasks.due_on = days.day
        ORDER BY days.day"
    )
    .select_as()
    .await
}
