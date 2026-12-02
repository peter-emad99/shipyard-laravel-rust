use laravel::broadcast::Channel;
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::model::update;
use laravel::prelude::*;
use laravel::time::civil::Date;
use laravel::validation::{Sometimes, invalid};
use laravel::workflow;
use serde::Serialize;
use serde_json::json;

use crate::actions;
use crate::events::{CommentLikesChanged, TaskChanged};
use crate::http::handlers::dashboard::describe_activity;
use crate::http::handlers::projects;
use crate::models::{
    Activity, ChecklistItem, Comment, CommentEntry, CommentLike, MemberRole, Membership, Priority, Project, Task,
    TaskPolicy, TaskStatus, User,
};
use crate::workflows::{checks, decision};

#[laravel::query]
#[derive(Serialize)]
pub struct TaskFilters {
    #[default]
    #[validate(max_length(100))]
    pub q: String,
    pub status: Option<TaskStatus>,
    pub priority: Option<Priority>,
    #[default = "assigned".to_string()]
    #[validate(one_of("assigned", "created", "all"))]
    pub scope: String,
}

/// “Load earlier” asks for the comments before the oldest one on the page...
#[laravel::query]
pub struct CommentWindow {
    pub before: Option<i64>,
}

/// A PATCH body: every field is optional, so the board can send just `status`, and the edit
/// form can clear the due date by sending `null`...
#[laravel::input(fills = Task)]
#[validate(authorize(TaskPolicy::update, route("task")))]
pub struct EditTask {
    #[validate(required, max_length(160))]
    pub title: Sometimes<String>,
    #[fill(skip)]
    #[validate(max_length(5000))]
    pub body: Sometimes<Option<String>>,
    pub status: Sometimes<TaskStatus>,
    pub priority: Sometimes<Priority>,
    pub due_on: Sometimes<Option<Date>>,
    #[validate(exists(User::id))]
    pub assignee_id: Sometimes<Option<i64>>,
}

pub async fn index(
    Authenticated(user): Authenticated<User>,
    Query(filters): Query<TaskFilters>,
) -> laravel::Result<Page> {
    let project_ids = user.projects().query().select_column(Project::id);

    let matching = Task::query()
        .filter(Task::project_id.is_in(project_ids))
        .filter(match filters.scope.as_str() {
            "assigned" => Some(Task::assignee_id.eq(user.id)),
            "created" => Some(Task::creator_id.eq(user.id)),
            _ => None,
        })
        .filter(filters.status.map(|status| Task::status.eq(status)))
        .filter(filters.priority.map(|priority| Task::priority.eq(priority)));

    let tasks = if filters.q.is_empty() {
        matching
            .with((Task::project, Task::assignee))
            .order_by(Task::completed_at)
            .order_by(Task::due_on)
            .order_by(Task::id.desc())
            .paginate(12)
            .await?
    } else {
        // Search engines can't index enum columns or run subqueries, so the filters run here and
        // the search gets the matching IDs.
        Task::search(&filters.q)
            .filter(Task::id.is_in(matching.pluck(Task::id).await?))
            .with((Task::project, Task::assignee))
            .paginate(12)
            .await?
    }
    .appends(&filters);

    head::merge(Head::new().title("Tasks"));

    Ok(inertia::render(
        "Tasks/Index",
        props! {
            tasks,
            filters,
            projects => inertia::lazy(async move || writable_projects(&user).await),
        },
    ))
}

/// The active projects this user may add tasks to...
async fn writable_projects(user: &User) -> laravel::Result<Vec<serde_json::Value>> {
    let projects = user
        .projects()
        .joined()
        .query(|projects| {
            projects
                .filter(Project::active() & Membership::role.ne(MemberRole::Viewer))
                .order_by(Project::name)
        })
        .get()
        .await?;

    Ok(projects
        .iter()
        .map(|project| json!({ "name": project.name, "slug": project.slug, "color": project.color }))
        .collect())
}

pub async fn show(
    Authenticated(user): Authenticated<User>,
    task: Task,
    Query(window): Query<CommentWindow>,
) -> laravel::Result<Page> {
    user.authorize(TaskPolicy::view, &task).await?;

    let task = Task::query()
        .with((Task::project, Task::creator, Task::assignee))
        .with(Task::attachments.with(crate::models::Attachment::user))
        .find_or_fail(task.id)
        .await?;

    head::merge(Head::new().title(&task.title));

    let task_id = task.id;
    let user_id = user.id;
    let subject = task.clone();
    let channel = Channel::private(format!("tasks.{}", task.id))?;

    let can = json!({
        "update": user.can(TaskPolicy::update, &task).await?,
        "delete": user.can(TaskPolicy::delete, &task).await?,
        "review": user.can(TaskPolicy::review, &task).await?,
    });

    let members = task
        .project
        .members()
        .query()
        .order_by(User::name)
        .get()
        .await?
        .iter()
        .map(User::summary)
        .collect::<Vec<_>>();

    Ok(inertia::render(
        "Tasks/Show",
        props! {
            can,
            members,
            review_pending => inertia::lazy(async move || Ok::<_, laravel::Error>(
                workflow::waiting_for(decision(task_id)).await?.is_some()
            ))
            .live(inertia::on_channel::<TaskChanged>(channel.clone())),
            checks_pending => inertia::lazy(async move || Ok::<_, laravel::Error>(
                workflow::waiting_for(checks(task_id)).await?.is_some()
            ))
            .live(inertia::on_channel::<TaskChanged>(channel.clone())),
            me => user.summary(),
            checklist => inertia::lazy(async move || {
                ChecklistItem::query()
                    .filter(ChecklistItem::task_id.eq(task_id))
                    .order_by(ChecklistItem::id)
                    .get()
                    .await
            })
            .live(inertia::on_channel::<TaskChanged>(channel.clone())),
            comments => inertia::lazy(async move || comments_before(task_id, window.before).await)
                .merge()
                .when(window.before.is_some(), inertia::Prop::prepend)
                .match_on("id"),
            comments_total => inertia::lazy(async move || {
                Comment::query().filter(Comment::task_id.eq(task_id)).count().await
            }),
            likes => inertia::lazy(async move || likes_on(task_id, user_id).await)
                .live(inertia::on_channel::<CommentLikesChanged>(channel.clone())),
            activity => inertia::defer(async move || {
                let activities = Activity::query()
                    .filter(Activity::subject.is(&subject))
                    .with((Activity::user, Activity::subject))
                    .latest(Activity::id)
                    .limit(20)
                    .get()
                    .await?;

                Ok::<_, laravel::Error>(activities.iter().map(describe_activity).collect::<Vec<_>>())
            })
            .live(inertia::on_channel::<TaskChanged>(channel.clone())),
            task => inertia::lazy(async move || task).live(inertia::on_channel::<TaskChanged>(channel)),
        },
    ))
}

/// The newest comments, or the ones just before `before`, oldest first...
async fn comments_before(task_id: i64, before: Option<i64>) -> laravel::Result<Vec<CommentEntry>> {
    let comments = Comment::query()
        .filter(Comment::task_id.eq(task_id))
        .filter(before.map(|id| Comment::id.lt(id)))
        .with(Comment::user)
        .order_by(Comment::id.desc())
        .limit(10)
        .get()
        .await?;

    Ok(comments
        .iter()
        .rev()
        .map(|comment| comment.entry(&comment.user))
        .collect())
}

#[derive(Serialize)]
struct Likes {
    comment_id: i64,
    count: i64,
    mine: bool,
}

async fn likes_on(task_id: i64, user_id: i64) -> laravel::Result<Vec<Likes>> {
    let liked = Comment::query()
        .filter(Comment::task_id.eq(task_id) & Comment::likes_count.gt(0))
        .get()
        .await?;

    let mine = CommentLike::query()
        .filter(CommentLike::user_id.eq(user_id))
        .filter(CommentLike::comment_id.is_in(liked.iter().map(|comment| comment.id)))
        .pluck(CommentLike::comment_id)
        .await?;

    Ok(liked
        .iter()
        .map(|comment| Likes {
            comment_id: comment.id,
            count: comment.likes_count,
            mine: mine.contains(&comment.id),
        })
        .collect())
}

pub async fn update(
    Authenticated(user): Authenticated<User>,
    mut task: Task,
    Valid(input): Valid<EditTask>,
) -> laravel::Result<Redirect> {
    if let Sometimes::Present(Some(assignee_id)) = input.assignee_id
        && Some(assignee_id) != task.assignee_id
        && !Project::find_or_fail(task.project_id)
            .await?
            .has_member(assignee_id)
            .await?
    {
        invalid!(assignee_id => "Assign the task to a project member.");
    }

    let previous_status = task.status;
    let previous_assignee = task.assignee_id;

    let body = match input.body.present() {
        Some(body) => body.clone().unwrap_or_default(),
        None => task.body.clone(),
    };

    update!(task { body, ..&input }).await?;

    actions::tasks::changed(task, &user, previous_status, previous_assignee).await?;

    Ok(Redirect::back())
}

pub async fn destroy(Authenticated(user): Authenticated<User>, task: Task) -> laravel::Result<Redirect> {
    user.authorize(TaskPolicy::delete, &task).await?;

    let project = Project::find_or_fail(task.project_id).await?;

    let title = task.title.clone();

    task.delete().await?;

    inertia::flash("toast", format!("Deleted “{title}”."))?;

    Ok(redirect!(projects::show, &project))
}
