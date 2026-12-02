use laravel::auth::{Access, policy};
use laravel::crypt::Encrypted;
use laravel::db::Condition;
use laravel::model::{
    BelongsTo, BelongsToMany, Draft, Faker, HasMany, HasOne, Hooks, IntoCreate, MorphMany, create, factory, join_row,
    model,
};
use laravel::prelude::*;
use laravel::str;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::{Activity, Task, User};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum MemberRole {
    Owner,
    Editor,
    Viewer,
}

impl MemberRole {
    pub fn label(self) -> &'static str {
        match self {
            Self::Owner => "an owner",
            Self::Editor => "an editor",
            Self::Viewer => "a viewer",
        }
    }
}

#[model(hooks, route_key = "slug")]
pub struct Project {
    pub id: i64,
    pub owner_id: i64,
    pub name: String,
    #[default]
    pub slug: String,
    pub description: Option<String>,
    #[default]
    pub color: String,
    pub webhook_url: Option<String>,
    #[serde(skip)]
    pub webhook_secret: Option<Encrypted<String>>,
    #[default]
    pub wait_for_checks: bool,
    pub archived_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to(foreign_key = "owner_id")]
    pub owner: BelongsTo<User>,
    #[belongs_to_many]
    pub members: BelongsToMany<User, Membership>,
    #[has_many]
    pub tasks: HasMany<Task>,
    #[has_many(filter = Task::completed_at.is_null())]
    pub open_tasks: HasMany<Task>,
    #[has_one(latest_of_many)]
    pub latest_task: HasOne<Option<Task>>,
    #[morph_many(Activity::subject)]
    pub activities: MorphMany<Activity>,
}

#[join_row(table = "project_user")]
pub struct Membership {
    pub role: MemberRole,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

impl Project {
    pub fn active() -> Condition {
        Project::archived_at.is_null()
    }

    pub fn is_archived(&self) -> bool {
        self.archived_at.is_some()
    }

    pub async fn has_member(&self, user_id: i64) -> laravel::Result<bool> {
        Ok(self.members().joined().find(user_id).await?.is_some())
    }

    pub async fn role_of(&self, user: &User) -> laravel::Result<Option<MemberRole>> {
        let member = self.members().joined().find(user.id).await?;

        Ok(member.map(|member| member.join.role))
    }
}

impl Hooks for Project {
    async fn creating(project: &mut Draft<Self>) -> laravel::Result<()> {
        if let Some(name) = project.get(Project::name) {
            let slug = format!("{}-{}", name.slug(), str::random(6).to_lowercase());
            project.set(Project::slug, slug);
        }

        Ok(())
    }
}

pub struct ProjectPolicy;

#[policy]
impl ProjectPolicy {
    fn before(user: &User) -> Option<bool> {
        user.is_admin.then_some(true)
    }

    pub async fn view(user: &User, project: &Project) -> laravel::Result<Access> {
        match project.role_of(user).await? {
            Some(_) => Ok(Access::allow()),
            None => Ok(Access::deny_as_not_found()),
        }
    }

    pub async fn update(user: &User, project: &Project) -> laravel::Result<Access> {
        match project.role_of(user).await? {
            Some(MemberRole::Owner | MemberRole::Editor) => Ok(Access::allow()),
            Some(MemberRole::Viewer) => Ok(Access::deny("Viewers can't change this project.")),
            None => Ok(Access::deny_as_not_found()),
        }
    }

    pub fn manage(user: &User, project: &Project) -> Access {
        if user.id == project.owner_id {
            Access::allow()
        } else {
            Access::deny("Only the project owner can do that.")
        }
    }
}

#[factory(Project)]
pub struct ProjectFactory;

impl ProjectFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Project> {
        let colors = ["indigo", "emerald", "amber", "rose", "sky", "violet"];
        let color = colors[fake.number(0..colors.len() as u32) as usize];

        create!(Project {
            owner: User::factory(),
            name: fake.company(),
            description: fake.sentence(),
            color,
        })
    }

    pub fn archived(self) -> Self {
        self.state(|project, _| project.archived_at(laravel::now()))
    }
}
