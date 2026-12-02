use app::jobs::SnapshotProjects;
use app::models::{Activity, MemberRole, Membership, Project, Task, TaskStatus, User};
use app::reports;
use laravel::db::{self, Builder, col};
use laravel::model::{create, joined};
use laravel::testing::prelude::*;
use laravel::time::Timestamp;

#[laravel::test]
async fn the_page_defers_every_report(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    project_for(&user, "Launch").await?;

    app.get("/reports")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Reports/Index")
        .deferred("charts", &["throughput", "trend", "workload"])
        .deferred("lists", &["leaderboard", "attention", "latest_activity"])
        .load_deferred_props()
        .await
        .has_count("throughput", 14)
        .has_count("trend", 0)
        .has_count("workload", 14)
        .has_count("leaderboard", 0)
        .has_count("latest_activity", 1);

    Ok(())
}

#[laravel::test]
async fn reports_leave_out_projects_you_are_not_in(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let stranger = User::factory().create().await?;
    let theirs = project_for(&stranger, "Secret").await?;
    let done = done_task(&theirs, &stranger, 1).await?;
    Activity::record_for_task(&done, Some(stranger.id), "finished it").await?;
    create!(Task {
        project: &theirs,
        creator: &stranger,
        title: "Late",
        due_on: Some(laravel::now().date().yesterday()?)
    })
    .await?;
    app.job(SnapshotProjects).await.assert_succeeded();

    app.get("/reports")
        .acting_as(&user)
        .await
        .assert_inertia()
        .load_deferred_props()
        .await
        .equals("throughput.13.running_total", 0)
        .has_count("trend", 0)
        .has_count("leaderboard", 0)
        .has_count("attention", 0)
        .has_count("latest_activity", 0);

    Ok(())
}

#[laravel::test]
async fn the_leaderboard_ranks_by_recent_completions_and_shares_ties(_app: Application) -> laravel::Result<()> {
    let ada = create!(User::factory() { name: "Ada" }).await?;
    let bob = create!(User::factory() { name: "Bob" }).await?;
    let cy = create!(User::factory() { name: "Cy" }).await?;
    let project = project_for(&ada, "Launch").await?;

    for user in [&ada, &ada, &bob, &bob, &cy] {
        done_task(&project, user, 1).await?;
    }
    done_task(&project, &cy, 60).await?;
    done_task(&project, &create!(User::factory() { name: "Old" }).await?, 60).await?;
    open_task(&project, &ada).await?;

    let rows = reports::leaderboard(ids(&project)).await?;
    let summary: Vec<_> = rows
        .iter()
        .map(|row| (row.name.as_str(), row.completed, row.open, row.position))
        .collect();

    assert_eq!(summary, [("Ada", 2, 1, 1), ("Bob", 2, 0, 1), ("Cy", 1, 0, 3)]);

    Ok(())
}

#[laravel::test]
async fn throughput_fills_quiet_days_and_keeps_a_running_total(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let project = project_for(&user, "Launch").await?;

    for days_ago in [0, 0, 2, 13, 14] {
        done_task(&project, &user, days_ago).await?;
    }

    let rows = reports::daily_throughput(ids(&project)).await?;
    let completed: Vec<_> = rows.iter().map(|row| row.completed).collect();
    let totals: Vec<_> = rows.iter().map(|row| row.running_total).collect();

    assert_eq!(completed, [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 2]);
    assert_eq!(totals, [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 4]);

    Ok(())
}

#[laravel::test]
async fn latest_activity_covers_tasks_projects_and_silent_projects(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let quiet = project_for(&user, "Quiet").await?;
    let busy = project_for(&user, "Busy").await?;
    let direct = project_for(&user, "Direct").await?;

    Activity::record_for_project(&busy, Some(user.id), "older").await?;
    let task = create!(Task {
        project: &busy,
        creator: &user,
        title: "Ship"
    })
    .await?;
    Activity::record_for_task(&task, None, "newest").await?;
    Activity::record_for_project(&direct, Some(user.id), "on the project").await?;

    let rows = reports::latest_activity(Project::query().select_column(Project::id)).await?;
    let summary: Vec<_> = rows
        .iter()
        .map(|row| (row.name.as_str(), row.description.as_deref(), row.user_name.is_some()))
        .collect();

    assert_eq!(
        summary,
        [
            ("Direct", Some("on the project"), true),
            ("Busy", Some("newest"), false),
            ("Quiet", None, false),
        ]
    );
    assert!(rows[2].happened_at.is_none());
    assert_eq!(quiet.slug, rows[2].slug);

    Ok(())
}

#[laravel::test]
async fn attention_lists_overdue_then_stale_tasks_once_each(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let project = project_for(&user, "Launch").await?;
    let yesterday = laravel::now().date().yesterday()?;

    for (title, due_on) in [("Stale", None), ("Both", Some(yesterday))] {
        create!(Task {
            project: &project,
            creator: &user,
            title,
            status: TaskStatus::InProgress,
            due_on
        })
        .await?;
    }
    create!(Task {
        project: &project,
        creator: &user,
        title: "Untouched todo"
    })
    .await?;

    app.travel(8.days());
    create!(Task {
        project: &project,
        creator: &user,
        title: "Fresh",
        status: TaskStatus::InProgress
    })
    .await?;

    let rows = reports::needs_attention(ids(&project)).await?;
    let summary: Vec<_> = rows
        .iter()
        .map(|row| (row.title.as_str(), row.reason.as_str()))
        .collect();

    assert_eq!(summary, [("Both", "overdue"), ("Stale", "stale")]);

    Ok(())
}

#[laravel::test]
async fn snapshots_refresh_instead_of_duplicating(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let project = project_for(&user, "Launch").await?;
    let empty = project_for(&user, "Empty").await?;
    let archived = project_for(&user, "Archived").await?;
    db::table("projects")
        .filter(col("id").eq(archived.id))
        .update(db::values! { archived_at: laravel::now().timestamp() })
        .await?;

    open_task(&project, &user).await?;
    app.job(SnapshotProjects).await.assert_succeeded();

    done_task(&project, &user, 0).await?;
    app.job(SnapshotProjects).await.assert_succeeded();

    let rows: Vec<(i64, i64, i64)> = db::table("project_snapshots")
        .select(["project_id", "open_tasks", "done_tasks"])
        .order_by("project_id")
        .get()
        .await?;

    assert_eq!(rows, [(project.id, 1, 1), (empty.id, 0, 0)]);

    let trend = reports::trend(Project::query().select_column(Project::id)).await?;
    assert_eq!((trend.len(), trend[0].open, trend[0].done), (1, 1, 1));

    Ok(())
}

#[laravel::test]
async fn workload_counts_open_tasks_for_every_day_in_the_window(_app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let stranger = User::factory().create().await?;
    let mine = project_for(&user, "Mine").await?;
    let theirs = project_for(&stranger, "Theirs").await?;
    let today = laravel::now().date();

    for days in [-1, 0, 0, 13, 14] {
        create!(Task {
            project: &mine,
            creator: &user,
            title: "Mine",
            due_on: Some(today.plus(days.days()))
        })
        .await?;
    }
    create!(Task {
        project: &mine,
        creator: &user,
        title: "Done",
        due_on: Some(today),
        completed_at: laravel::now()
    })
    .await?;
    create!(Task {
        project: &theirs,
        creator: &stranger,
        title: "Theirs",
        due_on: Some(today)
    })
    .await?;

    let rows = reports::workload(user.id).await?;
    let due: Vec<_> = rows.iter().map(|row| row.due).collect();

    assert_eq!(due, [2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]);
    assert_eq!(rows[0].day, today);

    Ok(())
}

fn ids(project: &Project) -> Builder {
    Project::query()
        .filter(Project::id.eq(project.id))
        .select_column(Project::id)
}

async fn project_for(owner: &User, name: &str) -> laravel::Result<Project> {
    let project = create!(Project {
        owner,
        name,
        color: "rose",
        description: "Ship it."
    })
    .await?;

    project
        .members()
        .attach((
            owner,
            joined!(Membership {
                role: MemberRole::Owner
            }),
        ))
        .await?;

    Ok(project)
}

async fn done_task(project: &Project, assignee: &User, days_ago: i64) -> laravel::Result<Task> {
    let completed_at: Timestamp = laravel::now().minus(days_ago.days()).timestamp();

    create!(Task {
        project,
        creator: assignee,
        title: "Done",
        assignee_id: Some(assignee.id),
        status: TaskStatus::Done,
        completed_at: Some(completed_at),
    })
    .await
}

async fn open_task(project: &Project, assignee: &User) -> laravel::Result<Task> {
    create!(Task {
        project,
        creator: assignee,
        title: "Open",
        assignee_id: Some(assignee.id)
    })
    .await
}
