use app::events::TaskCompleted;
use app::features;
use app::models::{MemberRole, Membership, Project, Task, TaskStatus, User};
use app::workflows::{ReviewDecision, ReviewTask, decision};
use laravel::event;
use laravel::feature;
use laravel::model::{create, joined};
use laravel::testing::prelude::*;

async fn task_for(owner: &User) -> laravel::Result<Task> {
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

    create!(Task {
        project: &project,
        creator: owner,
        title: "Write copy"
    })
    .await
}

#[laravel::test]
async fn a_patch_only_changes_the_fields_it_sends(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let task = task_for(&owner).await?;

    app.patch(format!("/tasks/{}", task.id))
        .acting_as(&owner)
        .json(json!({ "status": "in_progress" }))
        .await
        .assert_redirect();

    let task = Task::find_or_fail(task.id).await?;

    assert_eq!(task.status, TaskStatus::InProgress);
    assert_eq!(task.title, "Write copy");

    Ok(())
}

#[laravel::test]
async fn completing_a_task_dispatches_task_completed(app: Application) -> laravel::Result<()> {
    let events = event::fake().only::<TaskCompleted>();
    let owner = User::factory().create().await?;
    let task = task_for(&owner).await?;

    app.post(format!("/tasks/{}/completion", task.id))
        .acting_as(&owner)
        .await
        .assert_redirect();

    events.assert_dispatched_where::<TaskCompleted>(|event| event.task_id == task.id);
    assert!(Task::find_or_fail(task.id).await?.completed_at.is_some());

    Ok(())
}

#[laravel::test]
async fn the_task_page_has_live_comments(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let task = task_for(&owner).await?;

    app.post(format!("/tasks/{}/comments", task.id))
        .acting_as(&owner)
        .form([("body", "First!")])
        .await
        .assert_redirect();

    app.get(format!("/tasks/{}", task.id))
        .acting_as(&owner)
        .await
        .assert_inertia()
        .component("Tasks/Show")
        .equals("can.review", true)
        .has_count("comments", 1)
        .equals("comments.0.body", "First!");

    Ok(())
}

#[laravel::test]
async fn empty_comments_use_the_comment_error_bag(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let task = task_for(&owner).await?;
    let url = format!("/tasks/{}", task.id);

    app.post(format!("{url}/comments"))
        .acting_as(&owner)
        .from(&url)
        .form([("body", "")])
        .await
        .assert_invalid_in("comment", &["body"]);

    Ok(())
}

#[laravel::test]
async fn approving_a_review_completes_the_task(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let task = task_for(&owner).await?;

    let run = app.workflow(ReviewTask { task_id: task.id }).await;

    run.assert_step_ran("ask the owner")
        .assert_waiting_for(decision(task.id));

    run.resume(decision(task.id), ReviewDecision::Approved { reviewer_id: owner.id })
        .await
        .assert_step_ran("complete the task")
        .assert_completed();

    assert_eq!(Task::find_or_fail(task.id).await?.status, TaskStatus::Done);

    Ok(())
}

#[laravel::test]
async fn requesting_changes_sends_the_task_back_with_a_comment(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let task = task_for(&owner).await?;

    let run = app.workflow(ReviewTask { task_id: task.id }).await;

    run.resume(
        decision(task.id),
        ReviewDecision::ChangesRequested {
            reviewer_id: owner.id,
            note: "Shorter, please".into(),
        },
    )
    .await
    .assert_step_ran("send it back")
    .assert_completed();

    assert_eq!(Task::find_or_fail(task.id).await?.status, TaskStatus::InProgress);
    app.assert_database_has("comments", json!({ "task_id": task.id })).await;

    Ok(())
}

#[laravel::test]
async fn the_board_is_behind_a_feature_flag(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let task = task_for(&owner).await?;
    let project = Project::find_or_fail(task.project_id).await?;
    let url = format!("/projects/{}/board", project.slug);

    feature::fake(features::kanban_board, false);
    app.get(&url).acting_as(&owner).await.assert_redirect();

    feature::fake(features::kanban_board, true);
    app.get(&url)
        .acting_as(&owner)
        .await
        .assert_inertia()
        .component("Projects/Board");

    Ok(())
}
