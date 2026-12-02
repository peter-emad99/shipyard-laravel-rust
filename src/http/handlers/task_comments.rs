use laravel::inertia;
use laravel::model::create;
use laravel::prelude::*;

use crate::models::{Comment, CommentPolicy, Task, TaskPolicy, User};

#[laravel::input(fills = Comment)]
#[validate(authorize(TaskPolicy::view, route("task")), form = "comment")]
pub struct NewComment {
    #[validate(required, max_length(2000))]
    pub body: String,
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    task: Task,
    Valid(input): Valid<NewComment>,
) -> laravel::Result<Redirect> {
    create!(Comment {
        task: &task,
        user: &user,
        ..input
    })
    .await?;

    Ok(Redirect::back())
}

pub async fn destroy(Authenticated(user): Authenticated<User>, comment: Comment) -> laravel::Result<Redirect> {
    user.authorize(CommentPolicy::delete, &comment).await?;

    comment.delete().await?;

    inertia::flash("toast", "Comment deleted.")?;

    Ok(Redirect::back())
}
