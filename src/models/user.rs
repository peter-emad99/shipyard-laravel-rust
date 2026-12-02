use laravel::auth::{Authenticatable, MustVerifyEmail, RememberToken};
use laravel::db;
use laravel::hash::PasswordHash;
use laravel::mail::Address;
use laravel::model::{BelongsToMany, Faker, HasMany, IntoCreate, create, factory, model};
use laravel::notification::ReceivesMail;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::{Membership, Project, Task};

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize, db::Json)]
#[serde(default)]
pub struct Preferences {
    pub theme: String,
    pub digest: bool,
    pub learning_mode: bool,
}

impl Default for Preferences {
    fn default() -> Self {
        Self {
            theme: "system".into(),
            digest: true,
            learning_mode: true,
        }
    }
}

#[model]
#[derive(Authenticatable, MustVerifyEmail)]
pub struct User {
    pub id: i64,
    pub name: String,
    pub email: String,
    pub email_verified_at: Option<Timestamp>,
    #[serde(skip)]
    pub password: PasswordHash,
    #[serde(skip)]
    pub remember_token: Option<RememberToken>,
    pub avatar_path: Option<String>,
    #[default]
    pub is_admin: bool,
    #[serde(skip)]
    pub api_token: Option<String>,
    #[default]
    pub preferences: Preferences,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to_many]
    pub projects: BelongsToMany<Project, Membership>,
    #[has_many(foreign_key = "assignee_id")]
    pub assigned_tasks: HasMany<Task>,
    #[has_many(foreign_key = "assignee_id", filter = Task::completed_at.is_null())]
    pub open_tasks: HasMany<Task>,
}

impl User {
    pub fn avatar_url(&self) -> Option<String> {
        self.avatar_path.as_ref().map(|path| format!("/storage/{path}"))
    }

    pub fn summary(&self) -> UserSummary {
        UserSummary {
            id: self.id,
            name: self.name.clone(),
            email: self.email.clone(),
            avatar_url: self.avatar_url(),
        }
    }
}

/// The public face of a user that pages and broadcasts may show...
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct UserSummary {
    pub id: i64,
    pub name: String,
    pub email: String,
    pub avatar_url: Option<String>,
}

impl From<&User> for Address {
    fn from(user: &User) -> Self {
        Address::new(&user.email).with_name(&user.name)
    }
}

impl ReceivesMail for User {
    fn mail_address(&self) -> Option<Address> {
        Some(self.into())
    }
}

#[factory(User)]
pub struct UserFactory;

impl UserFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<User> {
        create!(User {
            name: fake.name(),
            email: fake.unique().email(),
            email_verified_at: laravel::now(),
            password: "password",
        })
    }

    pub fn unverified(self) -> Self {
        self.state(|user, _| user.email_verified_at(None::<Timestamp>))
    }

    pub fn admin(self) -> Self {
        self.state(|user, _| user.is_admin(true))
    }
}
