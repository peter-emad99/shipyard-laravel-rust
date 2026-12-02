use std::sync::Arc;

use app::events::{CommentPosted, TaskChanged, TaskCompleted};
use app::features;
use app::models::{Activity, ChecklistItem, Comment, MemberRole, Membership, Project, Task, TaskStatus, User};
use app::services::FileScanner;
use app::workflows::{ReviewDecision, ReviewTask, decision};
use async_trait::async_trait;
use laravel::http::UploadedFile;
use laravel::http::client::Attachment;
use laravel::model::{create, joined, update};
use laravel::testing::prelude::*;
use laravel::{broadcast, event, feature, storage};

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
async fn the_task_page_has_comments(app: Application) -> laravel::Result<()> {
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
async fn earlier_comments_are_merged_in_front(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let task = task_for(&owner).await?;

    for number in 1..=12 {
        create!(Comment {
            task: &task,
            user: &owner,
            body: format!("Comment {number}")
        })
        .await?;
    }

    let url = format!("/tasks/{}", task.id);
    let page = app.get(&url).acting_as(&owner).await.assert_inertia();
    page.has_count("comments", 10)
        .equals("comments.0.body", "Comment 3")
        .equals("comments_total", 12);

    let third = Comment::query().filter(Comment::body.eq("Comment 3")).sole().await?;

    app.get(format!("{url}?before={}", third.id))
        .acting_as(&owner)
        .await
        .assert_inertia()
        .has_count("comments", 2)
        .equals("comments.1.body", "Comment 2");

    Ok(())
}

#[laravel::test]
async fn a_new_comment_is_broadcast_in_full(app: Application) -> laravel::Result<()> {
    let broadcasts = broadcast::fake();
    let owner = User::factory().create().await?;
    let task = task_for(&owner).await?;

    app.post(format!("/tasks/{}/comments", task.id))
        .acting_as(&owner)
        .form([("body", "First!")])
        .await
        .assert_redirect();

    broadcasts.assert_broadcasted_where::<CommentPosted>(|event| {
        event.payload["comment"]["body"] == "First!" && event.payload["comment"]["user"]["name"] == owner.name
    });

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

    run.assert_step_ran("ask the reviewers")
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
        .component("Projects/Show")
        .equals("view", "board");

    Ok(())
}

#[laravel::test]
async fn searching_keeps_the_other_filters(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let task = task_for(&owner).await?;

    create!(Task {
        project_id: task.project_id,
        creator: &owner,
        title: "Write docs",
        status: TaskStatus::Review,
    })
    .await?;

    for (query, count) in [
        ("q=write&scope=all", 2),
        ("q=write&scope=all&status=review", 1),
        ("q=write&scope=all&priority=urgent", 0),
        ("q=write&scope=created", 2),
        ("q=write", 0),
    ] {
        app.get(format!("/tasks?{query}"))
            .acting_as(&owner)
            .await
            .assert_inertia()
            .has_count("tasks.data", count);
    }

    Ok(())
}

#[laravel::test]
async fn a_change_names_who_made_it(app: Application) -> laravel::Result<()> {
    let broadcasts = broadcast::fake();
    let owner = User::factory().create().await?;
    let task = task_for(&owner).await?;

    app.patch(format!("/tasks/{}", task.id))
        .acting_as(&owner)
        .json(json!({ "status": "in_progress" }))
        .await
        .assert_redirect();

    let channels = [
        format!("private-projects.{}", task.project_id),
        format!("private-tasks.{}", task.id),
    ];
    broadcasts.assert_broadcasted_where::<TaskChanged>(|event| {
        event.channels == channels
            && event.payload["actor_id"] == owner.id
            && event.payload["actor"] == owner.name
            && event.payload["summary"] == "moved “Write copy” to In Progress"
    });

    let activity = Activity::query().latest(Activity::id).first_or_fail().await?;
    assert_eq!(activity.user_id, Some(owner.id));

    Ok(())
}

#[laravel::test]
async fn a_deleted_task_is_only_announced_to_its_project(app: Application) -> laravel::Result<()> {
    let broadcasts = broadcast::fake();
    let owner = User::factory().create().await?;
    let task = task_for(&owner).await?;
    let project = format!("private-projects.{}", task.project_id);

    app.delete(format!("/tasks/{}", task.id))
        .acting_as(&owner)
        .await
        .assert_redirect();

    broadcasts.assert_broadcasted_where::<TaskChanged>(|event| {
        event.payload["action"] == "deleted" && event.channels == [project.clone()]
    });
    app.assert_database_has(
        "activities",
        json!({ "user_id": owner.id, "description": "deleted “Write copy”" }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn editing_cannot_assign_a_task_to_an_outsider(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let outsider = User::factory().create().await?;
    let task = task_for(&owner).await?;

    app.patch(format!("/tasks/{}", task.id))
        .acting_as(&owner)
        .json(json!({ "assignee_id": outsider.id }))
        .await
        .assert_invalid_messages(&[("assignee_id", "project member")]);

    Ok(())
}

#[laravel::test]
async fn the_task_list_offers_only_projects_you_can_add_to(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let viewer = User::factory().create().await?;
    let task = task_for(&owner).await?;
    let project = Project::find_or_fail(task.project_id).await?;

    project
        .members()
        .attach((
            &viewer,
            joined!(Membership {
                role: MemberRole::Viewer
            }),
        ))
        .await?;

    for (user, count) in [(&owner, 1), (&viewer, 0)] {
        app.get("/tasks")
            .acting_as(user)
            .await
            .assert_inertia()
            .has_count("projects", count);
    }

    Ok(())
}

#[laravel::test]
async fn a_task_needs_no_description(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let project = Project::find_or_fail(task_for(&owner).await?.project_id).await?;

    app.post(format!("/projects/{}/tasks", project.slug))
        .acting_as(&owner)
        .json(json!({ "title": "Ship it", "body": "", "priority": "medium", "due_on": null, "assignee_id": null }))
        .await
        .assert_redirect();

    let task = Task::query().filter(Task::title.eq("Ship it")).sole().await?;
    assert_eq!(task.body, "");

    app.patch(format!("/tasks/{}", task.id))
        .acting_as(&owner)
        .json(json!({ "body": "Details" }))
        .await;
    app.patch(format!("/tasks/{}", task.id))
        .acting_as(&owner)
        .json(json!({ "status": "in_progress" }))
        .await;
    assert_eq!(Task::find_or_fail(task.id).await?.body, "Details");

    app.patch(format!("/tasks/{}", task.id))
        .acting_as(&owner)
        .json(json!({ "body": "" }))
        .await
        .assert_redirect();
    assert_eq!(Task::find_or_fail(task.id).await?.body, "");

    Ok(())
}

#[laravel::test]
async fn the_checklist_is_replaced_as_a_whole(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let task = task_for(&owner).await?;
    let url = format!("/tasks/{}/checklist", task.id);

    for items in [
        json!([{ "title": "Draft" }, { "title": "Publish" }]),
        json!([{ "title": "Draft", "done": true }]),
    ] {
        app.put(&url)
            .acting_as(&owner)
            .json(json!({ "items": items }))
            .await
            .assert_redirect();
    }

    app.get(format!("/tasks/{}", task.id))
        .acting_as(&owner)
        .await
        .assert_inertia()
        .has_count("checklist", 1)
        .equals("checklist.0.title", "Draft")
        .equals("checklist.0.done", true);

    Ok(())
}

#[laravel::test]
async fn checklist_errors_name_the_item(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let task = task_for(&owner).await?;

    app.put(format!("/tasks/{}/checklist", task.id))
        .acting_as(&owner)
        .json(json!({ "items": [{ "title": "Draft" }, { "title": "" }] }))
        .await
        .assert_invalid(&["items.1.title"]);

    assert_eq!(task.checklist().count().await?, 0);

    Ok(())
}

#[laravel::test]
async fn attachments_may_be_text_but_not_disguised_binaries(app: Application) -> laravel::Result<()> {
    let _disk = storage::fake("local")?;
    let owner = User::factory().create().await?;
    let task = task_for(&owner).await?;
    let url = format!("/tasks/{}/attachments", task.id);

    app.post(&url)
        .acting_as(&owner)
        .attach("file", Attachment::from_data("Plain text", "notes.txt"))
        .await
        .assert_redirect()
        .assert_valid(&[]);

    for (name, contents) in [("page.html", "<p>Hi</p>"), ("notes.txt", "a\0b")] {
        app.post(&url)
            .acting_as(&owner)
            .attach("file", Attachment::from_data(contents, name))
            .await
            .assert_invalid_in("attachment", &["file"]);
    }

    assert_eq!(task.attachments().count().await?, 1);

    Ok(())
}

#[laravel::test]
async fn liking_a_comment_twice_counts_once(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let task = task_for(&owner).await?;
    let comment = create!(Comment {
        task: &task,
        user: &owner,
        body: "First!"
    })
    .await?;
    let url = format!("/comments/{}/like", comment.id);

    app.post(&url).acting_as(&owner).await.assert_redirect();
    app.post(&url).acting_as(&owner).await.assert_redirect();

    app.get(format!("/tasks/{}", task.id))
        .acting_as(&owner)
        .await
        .assert_inertia()
        .equals("likes.0.count", 1)
        .equals("likes.0.mine", true);

    app.delete(&url).acting_as(&owner).await.assert_redirect();
    app.delete(&url).acting_as(&owner).await.assert_redirect();

    assert_eq!(Comment::find_or_fail(comment.id).await?.likes_count, 0);

    Ok(())
}

#[laravel::test]
async fn a_copy_starts_over_with_the_same_checklist(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let mut task = task_for(&owner).await?;
    update!(task {
        status: TaskStatus::Done,
        completed_at: laravel::now()
    })
    .await?;
    task.checklist()
        .create_many([ChecklistItem::create().title("Draft").done(true)])
        .await?;

    app.post(format!("/tasks/{}/copies", task.id))
        .acting_as(&owner)
        .await
        .assert_redirect();

    let copy = Task::query().filter(Task::id.ne(task.id)).sole().await?;
    let checklist = copy.checklist().get().await?;

    assert_eq!(copy.title, "Copy of Write copy");
    assert_eq!(copy.status, TaskStatus::Todo);
    assert!(!copy.is_done());
    assert_eq!(checklist.len(), 1);
    assert!(!checklist[0].done);

    Ok(())
}

struct RejectEverything;

#[async_trait]
impl FileScanner for RejectEverything {
    async fn is_safe(&self, _file: &UploadedFile) -> laravel::Result<bool> {
        Ok(false)
    }
}

#[laravel::test]
async fn a_file_the_scanner_rejects_is_not_stored(app: Application) -> laravel::Result<()> {
    let _disk = storage::fake("local")?;
    let owner = User::factory().create().await?;
    let task = task_for(&owner).await?;
    app.swap_as::<dyn FileScanner>(Arc::new(RejectEverything));

    app.post(format!("/tasks/{}/attachments", task.id))
        .acting_as(&owner)
        .attach("file", Attachment::from_data("Plain text", "notes.txt"))
        .await
        .assert_invalid_in("attachment", &["file"]);

    assert_eq!(task.attachments().count().await?, 0);

    Ok(())
}
