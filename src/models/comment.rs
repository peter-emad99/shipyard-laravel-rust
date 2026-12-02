use laravel::auth::policy;
use laravel::model::{BelongsTo, Faker, IntoCreate, create, factory, model};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::{Task, User, UserSummary};

#[model]
pub struct Comment {
    pub id: i64,
    pub task_id: i64,
    pub user_id: i64,
    pub body: String,
    #[default]
    pub likes_count: i64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub task: BelongsTo<Task>,
    #[belongs_to]
    pub user: BelongsTo<User>,
}

/// What the task page and the `CommentPosted` broadcast show for a comment...
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct CommentEntry {
    pub id: i64,
    pub body: String,
    pub user: UserSummary,
    pub when: String,
}

impl Comment {
    pub fn entry(&self, user: &User) -> CommentEntry {
        CommentEntry {
            id: self.id,
            body: self.body.clone(),
            user: user.summary(),
            when: self.created_at.for_humans(),
        }
    }
}

pub struct CommentPolicy;

#[policy]
impl CommentPolicy {
    pub fn delete(user: &User, comment: &Comment) -> bool {
        user.is_admin || user.id == comment.user_id
    }
}

#[factory(Comment)]
pub struct CommentFactory;

impl CommentFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Comment> {
        create!(Comment {
            task: Task::factory(),
            user: User::factory(),
            body: fake.sentence(),
        })
    }
}
