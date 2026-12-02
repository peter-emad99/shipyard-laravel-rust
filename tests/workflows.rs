use std::cell::RefCell;

use app::mail::{GettingStartedTips, Welcome};
use app::models::{MemberRole, Membership, Project, Task, TaskStatus, User};
use app::notifications::{InboxNotice, ReviewRequestedNotice};
use app::workflows::{OnboardUser, ReviewDecision, ReviewTask, checks, decision};
use laravel::http::client;
use laravel::model::{create, joined, update};
use laravel::testing::prelude::*;
use laravel::{mail, notification, workflow};

#[laravel::test]
async fn creating_a_user_starts_onboarding(_app: Application) -> laravel::Result<()> {
    let workflows = workflow::fake();

    let user = User::factory().create().await?;

    workflows.assert_started_where::<OnboardUser>(|run| run.user_id == user.id);

    Ok(())
}

#[laravel::test]
async fn onboarding_sends_tips_to_users_who_have_not_created_a_task(app: Application) -> laravel::Result<()> {
    let mail = mail::fake();
    let user = User::factory().create().await?;

    let run = app.workflow(OnboardUser { user_id: user.id }).await;

    mail.assert_sent::<Welcome>();
    run.assert_sleeping();

    app.travel(3.days());
    run.advance().await.assert_step_ran("send tips").assert_completed();

    mail.assert_sent::<GettingStartedTips>();

    Ok(())
}

#[laravel::test]
async fn onboarding_skips_tips_once_the_user_has_created_a_task(app: Application) -> laravel::Result<()> {
    let mail = mail::fake();
    let user = User::factory().create().await?;

    let run = app.workflow(OnboardUser { user_id: user.id }).await;
    run.assert_sleeping();

    task_for(&user, None).await?;

    app.travel(3.days());
    run.advance()
        .await
        .assert_step_ran("count created tasks")
        .assert_step_not_ran("send tips")
        .assert_completed();

    mail.assert_not_sent::<GettingStartedTips>();

    Ok(())
}

#[laravel::test]
async fn an_unanswered_review_reminds_the_assignee_after_three_days(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let assignee = User::factory().create().await?;
    let task = task_for(&owner, Some(&assignee)).await?;
    let notifications = notification::fake();

    let run = app.workflow(ReviewTask { task_id: task.id }).await;

    app.travel(4.days());
    run.advance()
        .await
        .assert_step_ran("remind the assignee")
        .assert_step_not_ran("complete the task")
        .assert_completed();

    notifications.assert_sent_to_where::<InboxNotice>(&assignee, |sent| {
        sent.notification().message.title == "Review timed out"
    });

    Ok(())
}

#[laravel::test]
async fn two_different_reviewers_must_approve(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let editor = User::factory().create().await?;
    let task = task_for(&owner, None).await?;
    add_editor(&task, &editor).await?;

    let token = decision(task.id);
    let approval = |user: &User| ReviewDecision::Approved { reviewer_id: user.id };
    let run = app.workflow(ReviewTask { task_id: task.id }).await;

    run.assert_waiting_for(&token);
    run.resume(&token, approval(&owner)).await.assert_waiting_for(&token);
    run.resume(&token, approval(&owner)).await.assert_waiting_for(&token);
    run.resume(&token, approval(&editor)).await.assert_completed();

    assert!(Task::find_or_fail(task.id).await?.is_done());

    Ok(())
}

#[laravel::test]
async fn failed_checks_send_the_task_back_before_anyone_is_asked(app: Application) -> laravel::Result<()> {
    let http = client::fake();
    let owner = User::factory().create().await?;
    let task = task_for(&owner, None).await?;
    let mut project = Project::find_or_fail(task.project_id).await?;
    update!(project {
        webhook_url: "https://example.com/hook",
        wait_for_checks: true
    })
    .await?;

    let run = app.workflow(ReviewTask { task_id: task.id }).await;

    run.assert_waiting_for(checks(task.id));
    http.assert_sent(|request| {
        request.data()["callback_url"]
            .as_str()
            .is_some_and(|url| url.contains("signature"))
    });

    run.resume(checks(task.id), json!({ "passed": false }))
        .await
        .assert_step_not_ran("ask the reviewers")
        .assert_completed();

    assert_eq!(Task::find_or_fail(task.id).await?.status, TaskStatus::InProgress);

    Ok(())
}

#[laravel::test]
async fn the_approve_link_only_works_for_its_reviewer(app: Application) -> laravel::Result<()> {
    let notifications = notification::fake();
    let owner = User::factory().create().await?;
    let editor = User::factory().create().await?;
    let task = task_for(&owner, None).await?;
    add_editor(&task, &editor).await?;

    let run = app.workflow(ReviewTask { task_id: task.id }).await;
    let link = RefCell::new(String::new());
    notifications.assert_sent_to_where::<ReviewRequestedNotice>(&editor, |sent| {
        *link.borrow_mut() = sent.notification().approve_url.clone();
        true
    });

    let link = link.into_inner();

    app.get(&link).acting_as(&owner).await.assert_forbidden();
    app.get(&link)
        .acting_as(&editor)
        .await
        .assert_redirect_to(format!("/tasks/{}", task.id));

    run.advance().await.assert_step_ran("record approval 1");

    Ok(())
}

async fn add_editor(task: &Task, editor: &User) -> laravel::Result<()> {
    Project::find_or_fail(task.project_id)
        .await?
        .members()
        .attach((
            editor,
            joined!(Membership {
                role: MemberRole::Editor
            }),
        ))
        .await?;

    Ok(())
}

async fn task_for(owner: &User, assignee: Option<&User>) -> laravel::Result<Task> {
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
        title: "Write copy",
        assignee_id: assignee.map(|user| user.id),
    })
    .await
}
