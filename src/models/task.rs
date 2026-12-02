use laravel::auth::{Access, policy};
use laravel::db::Condition;
use laravel::model::{BelongsTo, Faker, HasMany, IntoCreate, create, factory, model};
use laravel::prelude::*;
use laravel::search::Searchable;
use laravel::time::Timestamp;
use laravel::time::civil::Date;
use serde::{Deserialize, Serialize};

use crate::models::{Attachment, ChecklistItem, Comment, MemberRole, Membership, Project, User};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum TaskStatus {
    Todo,
    InProgress,
    Review,
    Done,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Priority {
    Low,
    Medium,
    High,
    Urgent,
}

#[model(searchable)]
pub struct Task {
    pub id: i64,
    #[search(filterable)]
    pub project_id: i64,
    pub creator_id: i64,
    #[search(filterable)]
    pub assignee_id: Option<i64>,
    #[search(weight = 3)]
    pub title: String,
    #[default]
    #[search]
    pub body: String,
    #[default]
    pub status: TaskStatus,
    #[default]
    pub priority: Priority,
    pub due_on: Option<Date>,
    pub completed_at: Option<Timestamp>,
    #[search(sortable)]
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub project: BelongsTo<Project>,
    #[belongs_to(foreign_key = "creator_id")]
    pub creator: BelongsTo<User>,
    #[belongs_to(foreign_key = "assignee_id")]
    pub assignee: BelongsTo<Option<User>>,
    #[has_many]
    pub comments: HasMany<Comment>,
    #[has_many]
    pub attachments: HasMany<Attachment>,
    #[has_many]
    pub checklist: HasMany<ChecklistItem>,
}

impl Searchable for Task {}

impl Task {
    pub fn open() -> Condition {
        Task::completed_at.is_null()
    }

    pub fn overdue() -> Condition {
        Task::open() & Task::due_on.lt(laravel::now().date())
    }

    pub fn due_on_day(day: Date) -> Condition {
        Task::open() & Task::due_on.eq(day)
    }

    pub fn is_done(&self) -> bool {
        self.completed_at.is_some()
    }

    /// The owner and the editors, except the person whose work it is (unless they own the project)...
    pub async fn reviewers(&self, project: &Project) -> laravel::Result<Vec<User>> {
        let members = project
            .members()
            .joined()
            .query(|members| members.filter(Membership::role.ne(MemberRole::Viewer)))
            .get()
            .await?;

        Ok(members
            .into_iter()
            .filter(|member| member.id == project.owner_id || self.assignee_id != Some(member.id))
            .map(|member| member.model)
            .collect())
    }
}

pub struct TaskPolicy;

#[policy]
impl TaskPolicy {
    fn before(user: &User) -> Option<bool> {
        user.is_admin.then_some(true)
    }

    pub async fn view(user: &User, task: &Task) -> laravel::Result<Access> {
        match Self::role(user, task).await? {
            Some(_) => Ok(Access::allow()),
            None => Ok(Access::deny_as_not_found()),
        }
    }

    pub async fn update(user: &User, task: &Task) -> laravel::Result<Access> {
        match Self::role(user, task).await? {
            Some(MemberRole::Owner | MemberRole::Editor) => Ok(Access::allow()),
            Some(MemberRole::Viewer) if task.assignee_id == Some(user.id) => Ok(Access::allow()),
            Some(MemberRole::Viewer) => Ok(Access::deny("Viewers can only update their own tasks.")),
            None => Ok(Access::deny_as_not_found()),
        }
    }

    pub async fn delete(user: &User, task: &Task) -> laravel::Result<Access> {
        if task.creator_id == user.id {
            return Ok(Access::allow());
        }

        match Self::role(user, task).await? {
            Some(MemberRole::Owner) => Ok(Access::allow()),
            _ => Ok(Access::deny("Only the creator or the project owner can delete a task.")),
        }
    }

    pub async fn review(user: &User, task: &Task) -> laravel::Result<Access> {
        match Self::role(user, task).await? {
            Some(MemberRole::Owner) => Ok(Access::allow()),
            Some(MemberRole::Editor) if task.assignee_id != Some(user.id) => Ok(Access::allow()),
            _ => Ok(Access::deny("The owner and the other editors review tasks.")),
        }
    }
}

impl TaskPolicy {
    async fn role(user: &User, task: &Task) -> laravel::Result<Option<MemberRole>> {
        let project = Project::find_or_fail(task.project_id).await?;

        project.role_of(user).await
    }
}

#[factory(Task)]
pub struct TaskFactory;

impl TaskFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Task> {
        let statuses = [TaskStatus::Todo, TaskStatus::InProgress, TaskStatus::Review];
        let priorities = [Priority::Low, Priority::Medium, Priority::High, Priority::Urgent];

        create!(Task {
            project: Project::factory(),
            creator: User::factory(),
            title: fake.sentence(),
            body: fake.paragraph(),
            status: statuses[fake.number(0..statuses.len() as u32) as usize],
            priority: priorities[fake.number(0..priorities.len() as u32) as usize],
            due_on: fake.future_date(3.weeks()),
        })
    }

    pub fn done(self) -> Self {
        self.state(|task, _| task.status(TaskStatus::Done).completed_at(laravel::now()))
    }

    pub fn overdue(self) -> Self {
        self.state(|task, fake| {
            task.status(TaskStatus::Todo)
                .completed_at(None::<Timestamp>)
                .due_on(fake.past_date(2.weeks()))
        })
    }
}
