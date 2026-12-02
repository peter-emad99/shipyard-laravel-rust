use laravel::broadcast::Channel;
use laravel::cache;
use laravel::db::{self, col};
use laravel::head::{self, Head};
use laravel::inertia::{self, Page, props};
use laravel::model::{create, joined, update};
use laravel::prelude::*;
use serde::Serialize;
use serde_json::json;

use crate::events::{ProjectChanged, ProjectStatsCleared, TaskChanged};
use crate::http::handlers::dashboard::{self, describe_activity};
use crate::jobs::ForgetProjectStats;
use crate::models::{Activity, MemberRole, Membership, Project, ProjectPolicy, Task, TaskStatus, User};
use crate::support::ProjectArchived;

#[laravel::query]
#[derive(Serialize)]
pub struct ProjectFilters {
    #[default]
    #[validate(max_length(100))]
    pub search: String,
    #[default]
    pub archived: bool,
}

#[laravel::query]
#[derive(Serialize)]
pub struct TaskBoardFilters {
    pub status: Option<TaskStatus>,
}

#[laravel::input(fills = Project)]
#[validate(authenticated)]
pub struct NewProject {
    #[validate(required, max_length(80))]
    pub name: String,
    #[validate(max_length(500))]
    pub description: Option<String>,
    #[validate(required, one_of("indigo", "emerald", "amber", "rose", "sky", "violet"))]
    pub color: String,
}

#[laravel::input(fills = Project)]
#[validate(authorize(ProjectPolicy::update, route("project")))]
pub struct EditProject {
    #[validate(required, max_length(80))]
    pub name: String,
    #[validate(max_length(500))]
    pub description: Option<String>,
    #[validate(required, one_of("indigo", "emerald", "amber", "rose", "sky", "violet"))]
    pub color: String,
    #[validate(url("https").message("Webhooks must use an HTTPS URL."))]
    pub webhook_url: Option<String>,
    #[fill(skip)]
    #[validate(min_length(16))]
    pub webhook_secret: Option<String>,
}

pub async fn index(
    Authenticated(user): Authenticated<User>,
    Query(filters): Query<ProjectFilters>,
) -> laravel::Result<Page> {
    let archived = if filters.archived {
        Project::archived_at.is_not_null()
    } else {
        Project::active()
    };

    let projects = user
        .projects()
        .query()
        .filter(archived)
        .filter((!filters.search.is_empty()).then(|| Project::name.contains(&filters.search)))
        .with(Project::owner)
        .with_count((Project::tasks, Project::open_tasks))
        .order_by(Project::name)
        .get()
        .await?;

    head::merge(Head::new().title(if filters.archived {
        "Archived projects"
    } else {
        "Projects"
    }));

    Ok(inertia::render("Projects/Index", props! { projects, filters }))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    session: Session,
    Valid(input): Valid<NewProject>,
) -> laravel::Result<Redirect> {
    let project = db::transaction(async |_| {
        let project = create!(Project { owner: &user, ..input }).await?;

        project
            .members()
            .attach((
                &user,
                joined!(Membership {
                    role: MemberRole::Owner
                }),
            ))
            .await?;

        Activity::record_for_project(
            &project,
            Some(user.id),
            format!("created the project “{}”", project.name),
        )
        .await?;

        Ok(project)
    })
    .await?;

    inertia::flash("toast", format!("Project “{}” created.", project.name))?;

    remember_recent_project(&session, &project);
    cache::forget(&dashboard::stats_key(user.id)).await?;

    Ok(Redirect::back())
}

pub async fn show(
    user: Authenticated<User>,
    session: Session,
    project: Project,
    filters: Query<TaskBoardFilters>,
) -> laravel::Result<Page> {
    page(user, session, project, filters, "list").await
}

/// The list and the board are one page, so switching between them only swaps `view`...
pub async fn page(
    Authenticated(user): Authenticated<User>,
    session: Session,
    project: Project,
    Query(filters): Query<TaskBoardFilters>,
    view: &'static str,
) -> laravel::Result<Page> {
    user.authorize(ProjectPolicy::view, &project).await?;

    remember_recent_project(&session, &project);
    head::merge(
        Head::new()
            .title(&project.name)
            .description(project.description.clone().unwrap_or_default()),
    );

    let project_id = project.id;
    let channel = Channel::private(format!("projects.{project_id}"))?;
    let role = project.role_of(&user).await?;

    let can = json!({
        "update": user.can(ProjectPolicy::update, &project).await?,
        "manage": user.can(ProjectPolicy::manage, &project).await?,
    });

    Ok(inertia::render(
        "Projects/Show",
        props! {
            view,
            role,
            can,
            filters,
            project => inertia::lazy(async move || project)
                .live(inertia::on_channel::<ProjectChanged>(channel.clone())),
            members => inertia::lazy(async move || members_of(project_id).await)
                .live(inertia::on_channel::<ProjectChanged>(channel.clone())),
            tasks => inertia::lazy(async move || {
                Task::query()
                    .filter(Task::project_id.eq(project_id))
                    .with(Task::assignee)
                    .with_count(Task::comments)
                    .order_by(Task::completed_at)
                    .order_by(Task::due_on)
                    .order_by(Task::id.desc())
                    .get()
                    .await
            })
            .live(inertia::on_channel::<TaskChanged>(channel.clone()))
            .throttle(1.seconds()),
            stats => inertia::defer(async move || stats_for(project_id).await)
                .live(inertia::on_channel::<ProjectStatsCleared>(channel.clone())),
            activity => inertia::optional(async move || {
                let project = Project::find_or_fail(project_id).await?;
                let activities = Activity::query()
                    .filter(
                        Activity::subject.is(&project)
                            | Activity::subject.of::<Task>().exists_where(Task::project_id.eq(project_id)),
                    )
                    .with((Activity::user, Activity::subject))
                    .latest(Activity::id)
                    .limit(20)
                    .get()
                    .await?;

                Ok::<_, laravel::Error>(activities.iter().map(describe_activity).collect::<Vec<_>>())
            })
            .live(inertia::on_channel::<TaskChanged>(channel.clone()))
            .live(inertia::on_channel::<ProjectChanged>(channel)),
        },
    ))
}

async fn members_of(project_id: i64) -> laravel::Result<Vec<serde_json::Value>> {
    let project = Project::find_or_fail(project_id).await?;
    let members = project
        .members()
        .joined()
        .query(|members| members.order_by(User::name))
        .get()
        .await?;

    Ok(members
        .iter()
        .map(|member| json!({ "user": member.summary(), "role": member.join.role }))
        .collect())
}

pub async fn edit(Authenticated(user): Authenticated<User>, project: Project) -> laravel::Result<Page> {
    user.authorize(ProjectPolicy::update, &project).await?;

    let has_secret = project.webhook_secret.is_some();

    head::merge(Head::new().title(format!("Edit {}", project.name)));

    Ok(inertia::render("Projects/Edit", props! { project, has_secret }))
}

pub async fn update(mut project: Project, Valid(input): Valid<EditProject>) -> laravel::Result<Redirect> {
    if project.is_archived() {
        return Err(ProjectArchived { name: project.name }.into());
    }

    let secret = input.webhook_secret.clone();

    update!(project { ..&input }).await?;

    if let Some(secret) = secret {
        update!(project { webhook_secret: secret }).await?;
    }

    inertia::flash("toast", "Project saved.")?;

    Ok(redirect!(show, &project))
}

pub async fn destroy(Authenticated(user): Authenticated<User>, project: Project) -> laravel::Result<Redirect> {
    user.authorize(ProjectPolicy::manage, &project).await?;

    let name = project.name.clone();

    project.delete().await?;

    inertia::flash("toast", format!("Deleted “{name}”."))?;

    Ok(redirect!(index))
}

async fn stats_for(project_id: i64) -> laravel::Result<serde_json::Value> {
    cache::remember(&ForgetProjectStats::key(project_id), 10.minutes(), async || {
        let today = laravel::now().date();

        let (total, done, overdue): (i64, i64, i64) = db::table("tasks")
            .filter(col("project_id").eq(project_id))
            .select((
                col("*").count(),
                col("completed_at").count(),
                db::raw!("count(case when completed_at is null and due_on < {today} then 1 end)"),
            ))
            .sole()
            .await?;

        Ok::<_, laravel::Error>(json!({
            "total": total,
            "done": done,
            "overdue": overdue,
            "progress": (done * 100).checked_div(total).unwrap_or(0),
            "computed_at": laravel::now().format("%H:%M:%S"),
        }))
    })
    .await
}

fn remember_recent_project(session: &Session, project: &Project) {
    let mut recent: Vec<serde_json::Value> = session.get("recent_projects").unwrap_or_default();

    recent.retain(|entry| entry["slug"] != project.slug);
    recent.insert(
        0,
        json!({ "name": project.name, "slug": project.slug, "color": project.color }),
    );
    recent.truncate(4);

    session.put("recent_projects", recent);
}
