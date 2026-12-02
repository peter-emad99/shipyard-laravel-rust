use laravel::model::{BelongsTo, MorphTo, MorphType, create, model, morph};
use laravel::time::Timestamp;

use crate::models::{Project, Task, User};

#[morph]
pub enum Subject {
    Project(Project),
    Task(Task),
}

/// One line in a project's activity feed, pointing at the project or task it describes...
#[model]
pub struct Activity {
    pub id: i64,
    pub user_id: Option<i64>,
    pub subject_type: MorphType<Subject>,
    pub subject_id: i64,
    pub description: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub user: BelongsTo<Option<User>>,
    #[morph_to]
    pub subject: MorphTo<Subject>,
}

impl Activity {
    pub async fn record_for_task(
        task: &Task,
        user_id: Option<i64>,
        description: impl Into<String>,
    ) -> laravel::Result<Activity> {
        create!(Activity {
            user_id,
            subject: task,
            description: description.into(),
        })
        .await
    }

    pub async fn record_for_project(
        project: &Project,
        user_id: Option<i64>,
        description: impl Into<String>,
    ) -> laravel::Result<Activity> {
        create!(Activity {
            user_id,
            subject: project,
            description: description.into(),
        })
        .await
    }
}
