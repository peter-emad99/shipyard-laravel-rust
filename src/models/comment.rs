use laravel::auth::policy;
use laravel::model::{BelongsTo, Faker, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::{Task, User};

#[model]
pub struct Comment {
    pub id: i64,
    pub task_id: i64,
    pub user_id: i64,
    pub body: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub task: BelongsTo<Task>,
    #[belongs_to]
    pub user: BelongsTo<User>,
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
