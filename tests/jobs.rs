use app::actions::export_progress::{self, ExportProgress};
use app::actions::project_stats;
use app::events::ProjectStatsRefreshed;
use app::jobs::{DeliverWebhook, RefreshProjectStats, RemindAssignee, SendDueReminders, WriteExport};
use app::models::{Project, Task, User};
use app::notifications::DueSoonNotice;
use laravel::http::client;
use laravel::model::{create, update};
use laravel::testing::prelude::*;
use laravel::time::civil::Date;
use laravel::{broadcast, cache, notification, queue, storage};

#[laravel::test]
async fn due_reminders_batch_one_job_per_assignee(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let ada = User::factory().create().await?;
    let grace = User::factory().create().await?;
    let project = project_for(&owner).await?;
    let tomorrow = laravel::now().date().tomorrow()?;
    let next_week = tomorrow.checked_add(6.days())?;

    task(&project, &owner, "Ada one", Some(&ada), tomorrow).await?;
    task(&project, &owner, "Ada two", Some(&ada), tomorrow).await?;
    task(&project, &owner, "Grace", Some(&grace), tomorrow).await?;
    task(&project, &owner, "Nobody", None, tomorrow).await?;
    task(&project, &owner, "Later", Some(&owner), next_week).await?;

    let queue = queue::fake();

    app.job(SendDueReminders).await.assert_succeeded();

    queue.assert_batched(|batch| {
        batch.name() == Some("Due reminders") && batch.allows_failures() && batch.jobs().len() == 2
    });

    Ok(())
}

#[laravel::test]
async fn no_tasks_due_tomorrow_means_no_batch(app: Application) -> laravel::Result<()> {
    let queue = queue::fake();

    app.job(SendDueReminders).await.assert_succeeded();

    queue.assert_nothing_batched();

    Ok(())
}

#[laravel::test]
async fn a_reminder_lists_the_assignees_tasks_due_tomorrow(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let ada = User::factory().create().await?;
    let project = project_for(&owner).await?;
    let tomorrow = laravel::now().date().tomorrow()?;

    task(&project, &owner, "Write copy", Some(&ada), tomorrow).await?;
    task(&project, &owner, "Book venue", Some(&ada), tomorrow).await?;
    task(&project, &owner, "Not mine", Some(&owner), tomorrow).await?;

    let notifications = notification::fake();

    app.job(RemindAssignee { user_id: ada.id }).await.assert_succeeded();

    notifications
        .assert_sent_to_where::<DueSoonNotice>(&ada, |sent| sent.notification().titles == ["Book venue", "Write copy"]);

    Ok(())
}

#[laravel::test]
async fn refreshing_project_stats_caches_and_broadcasts_them(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let project = project_for(&owner).await?;
    let tomorrow = laravel::now().date().tomorrow()?;
    task(&project, &owner, "One", None, tomorrow).await?;

    let broadcasts = broadcast::fake();
    app.job(RefreshProjectStats { project_id: project.id })
        .await
        .assert_succeeded();

    assert_eq!(project_stats::cached(project.id).await?.total, 1);
    broadcasts.assert_broadcasted_where::<ProjectStatsRefreshed>(|event| {
        event.payload["__inertia"]["props"]["stats"]["total"] == 1
    });

    Ok(())
}

async fn project_for(owner: &User) -> laravel::Result<Project> {
    create!(Project {
        owner,
        name: "Launch",
        color: "rose",
        description: "Ship it."
    })
    .await
}

async fn task(
    project: &Project,
    creator: &User,
    title: &str,
    assignee: Option<&User>,
    due_on: Date,
) -> laravel::Result<Task> {
    create!(Task {
        project,
        creator,
        title,
        assignee_id: assignee.map(|user| user.id),
        due_on: Some(due_on),
    })
    .await
}

#[laravel::test]
async fn an_export_writes_one_row_per_task(app: Application) -> laravel::Result<()> {
    let _disk = storage::fake("local")?;
    let owner = create!(User::factory() { name: "Ada" }).await?;
    let project = project_for(&owner).await?;
    let tomorrow = laravel::now().date().tomorrow()?;

    task(&project, &owner, "First", Some(&owner), tomorrow).await?;
    task(&project, &owner, "Second", None, tomorrow).await?;

    app.job(WriteExport {
        project_id: project.id,
        user_id: owner.id,
        path: "exports/launch.csv".into(),
    })
    .await
    .assert_succeeded();

    let csv = storage::get("exports/launch.csv").await?;
    let csv = String::from_utf8_lossy(&csv);
    let lines: Vec<_> = csv.lines().collect();

    assert_eq!(
        export_progress::get(project.id, owner.id).await?,
        Some(ExportProgress::Emailing)
    );
    assert_eq!(lines.len(), 3);
    assert!(lines[1].contains("\"First\"") && lines[1].contains("\"Ada\""));
    assert!(lines[2].contains("\"Second\""));

    Ok(())
}

#[laravel::test]
async fn an_export_waits_while_another_one_runs(app: Application) -> laravel::Result<()> {
    let _disk = storage::fake("local")?;
    let owner = User::factory().create().await?;
    let project = project_for(&owner).await?;
    let lock = cache::lock(&format!("exports:{}", project.id), 1.minutes())?;
    assert!(lock.acquire().await?);

    app.job(WriteExport {
        project_id: project.id,
        user_id: owner.id,
        path: "exports/launch.csv".into(),
    })
    .await
    .assert_released();

    assert!(!storage::exists("exports/launch.csv").await?);

    Ok(())
}

#[laravel::test]
async fn webhooks_are_signed_and_limited_to_five_a_second(app: Application) -> laravel::Result<()> {
    let http = client::fake();
    let owner = User::factory().create().await?;
    let mut project = project_for(&owner).await?;
    update!(project {
        webhook_url: "https://example.com/hook",
        webhook_secret: "a-long-enough-secret".to_string()
    })
    .await?;

    let webhook = || DeliverWebhook {
        project_id: project.id,
        event: "task.completed".into(),
        payload: json!({ "task": 1 }),
    };

    for _ in 0..5 {
        app.job(webhook()).await.assert_succeeded();
    }
    // A worker puts a job that stopped with `TooManyAttempts` back on the queue...
    app.job(webhook()).await.assert_failed();

    http.assert_sent(|request| {
        request
            .header("x-shipyard-signature")
            .is_some_and(|signature| signature.starts_with("sha256=") && signature.len() == 71)
    });

    Ok(())
}
