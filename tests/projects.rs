use app::actions::export_progress::{self, ExportProgress};
use app::events::{InboxUpdated, ProjectChanged};
use app::jobs::{EmailExport, WriteExport};
use app::models::{InboxItem, MemberRole, Membership, Project, Task, TaskStatus, User};
use app::notifications::TaskAssignedNotice;
use laravel::broadcast;
use laravel::model::{create, joined, update};
use laravel::notification;
use laravel::queue;
use laravel::testing::prelude::*;

async fn project_with(owner: &User, members: &[(&User, MemberRole)]) -> laravel::Result<Project> {
    let project = create!(Project {
        owner,
        name: "Launch",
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

    for (member, role) in members {
        project
            .members()
            .attach((*member, joined!(Membership { role: *role })))
            .await?;
    }

    Ok(project)
}

#[laravel::test]
async fn guests_are_sent_to_the_login_page(app: Application) {
    app.get("/dashboard").await.assert_redirect_to("/login");
}

#[laravel::test]
async fn the_dashboard_defers_the_feed_and_insights(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/dashboard")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Dashboard")
        .has("stats")
        .has("tips")
        .deferred("feed", &["activity"])
        .deferred("insights", &["insights"]);

    Ok(())
}

#[laravel::test]
async fn creating_a_project_makes_you_its_owner(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/projects")
        .acting_as(&user)
        .form([("name", "Rocket"), ("color", "violet"), ("description", "To the moon")])
        .await
        .assert_redirect();

    let project = Project::first_where(Project::name.eq("Rocket"))
        .await?
        .expect("project was created");

    assert!(project.slug.starts_with("rocket-"));
    assert_eq!(project.role_of(&user).await?, Some(MemberRole::Owner));

    Ok(())
}

#[laravel::test]
async fn creating_a_project_flashes_a_toast_for_the_next_page(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/projects")
        .acting_as(&user)
        .from("/projects")
        .form([("name", "Rocket"), ("color", "violet"), ("description", "To the moon")])
        .follow_redirects()
        .await
        .assert_inertia()
        .component("Projects/Index")
        .flash("toast", "Project “Rocket” created.");

    Ok(())
}

#[laravel::test]
async fn reloading_only_tasks_skips_the_other_project_props(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let project = project_with(&owner, &[]).await?;

    let page = app
        .get(format!("/projects/{}", project.slug))
        .acting_as(&owner)
        .await
        .assert_inertia();

    page.reload_only(&["tasks"])
        .await
        .has("tasks")
        .missing("members")
        .missing("stats")
        // Shared with `inertia::always`, so a partial reload still brings the flags.
        .has("features");

    Ok(())
}

#[laravel::test]
async fn outsiders_get_a_404_instead_of_a_403(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let stranger = User::factory().create().await?;
    let project = project_with(&owner, &[]).await?;

    app.get(format!("/projects/{}", project.slug))
        .acting_as(&stranger)
        .await
        .assert_not_found();

    Ok(())
}

#[laravel::test]
async fn the_project_page_sends_live_tasks_and_deferred_stats(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let project = project_with(&owner, &[]).await?;

    app.get(format!("/projects/{}", project.slug))
        .acting_as(&owner)
        .await
        .assert_inertia()
        .component("Projects/Show")
        .equals("role", "owner")
        .equals("can.manage", true)
        .has("tasks")
        .missing("activity")
        .deferred("default", &["stats"]);

    Ok(())
}

#[laravel::test]
async fn task_errors_land_in_the_task_error_bag(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let project = project_with(&owner, &[]).await?;
    let url = format!("/projects/{}", project.slug);

    app.post(format!("{url}/tasks"))
        .acting_as(&owner)
        .from(&url)
        .form([("title", ""), ("priority", "high")])
        .await
        .assert_invalid_in("task", &["title"]);

    Ok(())
}

#[laravel::test]
async fn assigning_a_new_task_notifies_the_assignee(app: Application) -> laravel::Result<()> {
    let notifications = notification::fake();
    let owner = User::factory().create().await?;
    let teammate = User::factory().create().await?;
    let project = project_with(&owner, &[(&teammate, MemberRole::Editor)]).await?;

    app.post(format!("/projects/{}/tasks", project.slug))
        .acting_as(&owner)
        .json(json!({ "title": "Write docs", "priority": "high", "assignee_id": teammate.id }))
        .await
        .assert_redirect();

    app.assert_database_has("tasks", json!({ "title": "Write docs", "assignee_id": teammate.id }))
        .await;
    notifications.assert_sent_to::<TaskAssignedNotice>(&teammate);

    Ok(())
}

#[laravel::test]
async fn tasks_can_only_be_assigned_to_members(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let outsider = User::factory().create().await?;
    let project = project_with(&owner, &[]).await?;

    app.post(format!("/projects/{}/tasks", project.slug))
        .acting_as(&owner)
        .json(json!({ "title": "Sneaky", "priority": "low", "assignee_id": outsider.id }))
        .await
        .assert_invalid_messages(&[("assignee_id", "project member")]);

    Ok(())
}

#[laravel::test]
async fn viewers_cannot_add_tasks(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let viewer = User::factory().create().await?;
    let project = project_with(&owner, &[(&viewer, MemberRole::Viewer)]).await?;

    app.post(format!("/projects/{}/tasks", project.slug))
        .acting_as(&viewer)
        .json(json!({ "title": "Nope", "priority": "low" }))
        .await
        .assert_forbidden();

    Ok(())
}

#[laravel::test]
async fn archived_projects_answer_423(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let mut project = project_with(&owner, &[]).await?;

    update!(project {
        archived_at: laravel::now()
    })
    .await?;

    app.put(format!("/projects/{}", project.slug))
        .acting_as(&owner)
        .json(json!({ "name": "Renamed", "color": "sky" }))
        .await
        .assert_status(423);

    Ok(())
}

#[laravel::test]
async fn inviting_requires_an_existing_account(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let project = project_with(&owner, &[]).await?;
    let url = format!("/projects/{}", project.slug);

    app.post(format!("{url}/members"))
        .acting_as(&owner)
        .from(&url)
        .form([("email", "nobody@example.com"), ("role", "editor")])
        .await
        .assert_invalid_in("invite", &["email"]);

    Ok(())
}

#[laravel::test]
async fn exporting_chains_two_jobs_on_the_exports_queue(app: Application) -> laravel::Result<()> {
    let queue = queue::fake();
    let owner = User::factory().create().await?;
    let project = project_with(&owner, &[]).await?;

    app.post(format!("/projects/{}/export", project.slug))
        .acting_as(&owner)
        .await
        .assert_redirect();

    queue.assert_chained::<(WriteExport, EmailExport)>();
    queue.assert_pushed_where::<WriteExport>(|job| job.project_id == project.id && job.queue() == "exports");

    Ok(())
}

#[laravel::test]
async fn a_failed_membership_rolls_the_project_back(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    laravel::db::query!("DROP TABLE project_user").statement().await?;

    app.post("/projects")
        .acting_as(&user)
        .form([("name", "Rocket"), ("color", "violet")])
        .await
        .assert_server_error();

    assert_eq!(Project::query().count().await?, 0);

    Ok(())
}

#[laravel::test]
async fn project_stats_count_total_done_and_overdue(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let project = project_with(&owner, &[]).await?;
    let yesterday = laravel::now().date().yesterday()?;

    create!(Task {
        project: &project,
        creator: &owner,
        title: "Late",
        due_on: Some(yesterday)
    })
    .await?;
    create!(Task {
        project: &project,
        creator: &owner,
        title: "Open"
    })
    .await?;
    create!(Task {
        project: &project,
        creator: &owner,
        title: "Done late",
        due_on: Some(yesterday),
        completed_at: laravel::now()
    })
    .await?;

    app.get(format!("/projects/{}", project.slug))
        .acting_as(&owner)
        .await
        .assert_inertia()
        .load_deferred_props()
        .await
        .equals("stats.total", 3)
        .equals("stats.done", 1)
        .equals("stats.overdue", 1)
        .equals("stats.progress", 33);

    Ok(())
}

#[laravel::test]
async fn dashboard_insights_count_every_status(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let project = project_with(&owner, &[]).await?;

    create!(Task {
        project: &project,
        creator: &owner,
        title: "One"
    })
    .await?;
    create!(Task {
        project: &project,
        creator: &owner,
        title: "Two"
    })
    .await?;

    app.get("/dashboard")
        .acting_as(&owner)
        .await
        .assert_inertia()
        .equals("stats.projects", 1)
        .load_deferred_groups(&["insights"])
        .await
        .equals(
            "insights.by_status",
            json!([
                { "status": "todo", "count": 2 },
                { "status": "in_progress", "count": 0 },
                { "status": "review", "count": 0 },
                { "status": "done", "count": 0 },
            ]),
        );

    Ok(())
}

#[laravel::test]
async fn a_new_project_returns_you_to_where_you_were(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/projects")
        .acting_as(&user)
        .from("/dashboard")
        .form([("name", "Rocket"), ("color", "violet")])
        .await
        .assert_redirect_to("/dashboard");

    app.get("/dashboard")
        .acting_as(&user)
        .await
        .assert_inertia()
        .equals("stats.projects", 1);

    Ok(())
}

#[laravel::test]
async fn a_task_can_start_in_any_column(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let project = project_with(&owner, &[]).await?;

    app.post(format!("/projects/{}/tasks", project.slug))
        .acting_as(&owner)
        .json(json!({ "title": "Shipped", "priority": "low", "status": "done" }))
        .await
        .assert_redirect();

    let task = Task::query().first_or_fail().await?;
    assert_eq!(task.status, TaskStatus::Done);
    assert!(task.completed_at.is_some());

    Ok(())
}

#[laravel::test]
async fn membership_changes_are_broadcast_and_recorded(app: Application) -> laravel::Result<()> {
    let _notifications = notification::fake();
    let broadcasts = broadcast::fake();
    let owner = User::factory().create().await?;
    let teammate = create!(User::factory() { name: "Ada" }).await?;
    let project = project_with(&owner, &[]).await?;
    let channel = format!("private-projects.{}", project.id);

    app.post(format!("/projects/{}/members", project.slug))
        .acting_as(&owner)
        .form([("email", teammate.email.as_str()), ("role", "editor")])
        .await
        .assert_redirect();

    broadcasts.assert_broadcasted_where::<ProjectChanged>(|event| {
        event.channels == [channel.clone()] && event.payload["summary"] == "added Ada as an editor"
    });
    app.assert_database_has(
        "activities",
        json!({ "user_id": owner.id, "description": "added Ada as an editor" }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn the_assignee_picker_lists_members_with_their_open_tasks(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let outsider = User::factory().create().await?;
    let project = create!(Project {
        owner: &owner,
        name: "Launch",
        color: "rose"
    })
    .await?;
    project
        .members()
        .attach((
            &owner,
            joined!(Membership {
                role: MemberRole::Owner
            }),
        ))
        .await?;
    create!(Task {
        project: &project,
        creator: &owner,
        title: "Open",
        assignee_id: Some(owner.id)
    })
    .await?;

    let url = format!("/projects/{}/members", project.slug);

    app.get(&url)
        .acting_as(&owner)
        .await
        .assert_ok()
        .assert_json_path("0.name", &owner.name)
        .assert_json_path("0.open_tasks", 1);

    app.get(&url).acting_as(&outsider).await.assert_not_found();

    Ok(())
}

#[laravel::test]
async fn export_progress_is_streamed_until_it_ends(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let project = project_with(&owner, &[]).await?;
    export_progress::put(project.id, owner.id, ExportProgress::Done).await?;

    app.get(format!("/projects/{}/export", project.slug))
        .acting_as(&owner)
        .await
        .assert_ok()
        .assert_header("content-type", "text/event-stream")
        .assert_see("\"state\":\"done\"")
        .assert_see("</stream>");

    Ok(())
}

#[laravel::test]
async fn tasks_download_as_streamed_json(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let project = project_with(&owner, &[]).await?;
    create!(Task {
        project: &project,
        creator: &owner,
        title: "Write copy"
    })
    .await?;

    app.get(format!("/projects/{}/tasks", project.slug))
        .acting_as(&owner)
        .await
        .assert_ok()
        .assert_json_path("tasks.0.title", "Write copy");

    Ok(())
}

#[laravel::test]
async fn reading_the_inbox_broadcasts_the_new_unread_count(app: Application) -> laravel::Result<()> {
    let broadcasts = broadcast::fake();
    let user = User::factory().create().await?;
    create!(InboxItem {
        user_id: user.id,
        title: "Assigned",
        body: "You have a task.",
    })
    .await?;
    let channel = format!("private-users.{}", user.id);

    app.post("/notifications/read").acting_as(&user).await.assert_redirect();

    // The bell takes the value from the broadcast itself, without a reload.
    broadcasts.assert_broadcasted_where::<InboxUpdated>(|event| {
        event.channels == [channel.clone()] && event.payload["__inertia"]["props"]["unread"] == 0
    });

    Ok(())
}
