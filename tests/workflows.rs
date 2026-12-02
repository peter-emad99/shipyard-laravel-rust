use app::mail::{GettingStartedTips, Welcome};
use app::models::{MemberRole, Membership, Project, Task, User};
use app::notifications::InboxNotice;
use app::workflows::{OnboardUser, ReviewTask};
use laravel::model::{create, joined};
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
