use laravel::db::{self, seeder, values};
use laravel::model::{create, joined};
use laravel::prelude::*;

use crate::models::{Activity, Comment, MemberRole, Membership, Priority, Project, Task, TaskStatus, User};

/// Seeds a realistic workspace: three people you can log in as, three projects with members
/// in different roles, and tasks in every state...
#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    let admin = create!(User::factory() {
        name: "Test User",
        email: "test@example.com",
        is_admin: true,
    })
    .await?;

    let abigail = create!(User::factory() { name: "Abigail Otwell", email: "abigail@example.com" }).await?;
    let james = create!(User::factory() { name: "James Brooks", email: "james@example.com" }).await?;
    let teammates = User::factory().count(5).create().await?;

    let launch = project(
        &admin,
        "Website relaunch",
        "rose",
        "New marketing site, docs, and pricing page.",
    )
    .await?;
    let mobile = project(
        &abigail,
        "Mobile app",
        "emerald",
        "iOS and Android apps for task triage on the go.",
    )
    .await?;
    let infra = project(&admin, "Infrastructure", "sky", "Queues, workers, and observability.").await?;

    launch
        .members()
        .attach((
            &abigail,
            joined!(Membership {
                role: MemberRole::Editor
            }),
        ))
        .await?;
    launch
        .members()
        .attach((
            &james,
            joined!(Membership {
                role: MemberRole::Viewer
            }),
        ))
        .await?;
    mobile
        .members()
        .attach((
            &admin,
            joined!(Membership {
                role: MemberRole::Editor
            }),
        ))
        .await?;
    infra
        .members()
        .attach((
            &james,
            joined!(Membership {
                role: MemberRole::Editor
            }),
        ))
        .await?;

    for teammate in &teammates {
        launch
            .members()
            .attach((
                teammate,
                joined!(Membership {
                    role: MemberRole::Editor
                }),
            ))
            .await?;
    }

    let people = [&admin, &abigail, &james];

    let launch_tasks = [
        (
            "Design the new hero section",
            TaskStatus::InProgress,
            Priority::High,
            Some(2),
        ),
        ("Write pricing page copy", TaskStatus::Review, Priority::Medium, Some(4)),
        (
            "Migrate docs to the new theme",
            TaskStatus::Todo,
            Priority::Medium,
            Some(10),
        ),
        (
            "Set up redirects from old URLs",
            TaskStatus::Todo,
            Priority::Urgent,
            Some(-2),
        ),
        ("Pick a font pairing", TaskStatus::Done, Priority::Low, None),
        ("Add Open Graph images", TaskStatus::Todo, Priority::Low, Some(1)),
    ];

    seed_tasks(&launch, &people, &launch_tasks).await?;

    let mobile_tasks = [
        (
            "Offline mode for the task list",
            TaskStatus::InProgress,
            Priority::High,
            Some(7),
        ),
        (
            "Push notifications for assignments",
            TaskStatus::Todo,
            Priority::Medium,
            Some(14),
        ),
        ("App Store screenshots", TaskStatus::Todo, Priority::Low, Some(-1)),
        ("Sign in with Apple", TaskStatus::Done, Priority::High, None),
    ];

    seed_tasks(&mobile, &[&abigail, &admin, &abigail], &mobile_tasks).await?;

    let infra_tasks = [
        ("Move queues to Redis", TaskStatus::Review, Priority::High, Some(3)),
        (
            "Add tracing to workflow runs",
            TaskStatus::InProgress,
            Priority::Medium,
            Some(5),
        ),
        ("Nightly database backups", TaskStatus::Done, Priority::Urgent, None),
    ];

    seed_tasks(&infra, &[&admin, &james, &james], &infra_tasks).await?;

    let assignees = [admin.id, abigail.id, james.id];

    Task::factory()
        .count(18)
        .for_(Task::project, &launch)
        .for_(Task::creator, &admin)
        .state(move |task, fake| task.assignee_id(Some(assignees[fake.number(0..3u32) as usize])))
        .create()
        .await?;

    Task::factory()
        .done()
        .count(20)
        .for_(Task::project, &launch)
        .for_(Task::creator, &admin)
        .state(move |task, fake| {
            task.assignee_id(Some(assignees[fake.number(0..3u32) as usize]))
                .completed_at(laravel::now().minus((fake.number(0..14u32) as i64).days()))
        })
        .create()
        .await?;

    seed_snapshots(&launch).await
}

/// Two weeks of history for the Reports trend, which `SnapshotProjects` extends nightly...
async fn seed_snapshots(project: &Project) -> laravel::Result<()> {
    let today = laravel::now().date();

    let rows: Vec<_> = (0..14_i64)
        .map(|index| {
            values! {
                project_id: project.id,
                day: today.minus((13 - index).days()),
                open_tasks: 30 - index / 2,
                done_tasks: 3 + index,
            }
        })
        .collect();

    db::table("project_snapshots").insert(rows).await?;

    Ok(())
}

async fn project(owner: &User, name: &str, color: &str, description: &str) -> laravel::Result<Project> {
    let project = create!(Project {
        owner,
        name,
        color,
        description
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

    Activity::record_for_project(&project, Some(owner.id), format!("created the project “{name}”")).await?;

    Ok(project)
}

async fn seed_tasks(
    project: &Project,
    people: &[&User],
    tasks: &[(&str, TaskStatus, Priority, Option<i64>)],
) -> laravel::Result<()> {
    for (index, (title, status, priority, due_in)) in tasks.iter().enumerate() {
        let creator = people[0];
        let assignee = people[index % people.len()];
        let due_on = due_in.map(|days| laravel::now().date().plus(days.days()));

        let mut create = Task::create()
            .project(project)
            .creator(creator)
            .title(*title)
            .body(format!(
                "Context for “{title}”. Edit me, comment, or drag me across the board."
            ))
            .status(*status)
            .priority(*priority)
            .assignee_id(Some(assignee.id))
            .due_on(due_on);

        if *status == TaskStatus::Done {
            create = create.completed_at(laravel::now().minus((index as i64 + 1).days()));
        }

        let task = create.await?;

        Activity::record_for_task(&task, Some(creator.id), format!("created “{title}”")).await?;

        create!(Comment {
            task: &task,
            user: assignee,
            body: "On it — I'll post an update here once I have a first draft.",
        })
        .await?;
    }

    Ok(())
}
