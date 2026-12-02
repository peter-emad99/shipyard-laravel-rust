use laravel::broadcast;
use laravel::db;
use laravel::model::{FoundOrCreated, create, update};
use laravel::prelude::*;

use crate::events::CommentLikesChanged;
use crate::models::{Comment, CommentLike, Task, TaskPolicy, User};

/// Liking twice is the same as liking once: the second request finds the first one's row, and the
/// counter only moves when a row was added...
pub async fn store(Authenticated(user): Authenticated<User>, comment: Comment) -> laravel::Result<Redirect> {
    authorize(&user, &comment).await?;

    db::transaction_with_attempts(3, async |_| {
        let like = CommentLike::first_or_create(
            CommentLike::comment_id.eq(comment.id) & CommentLike::user_id.eq(user.id),
            create!(CommentLike { .. }),
        )
        .found_or_created()
        .await?;

        if let FoundOrCreated::Created(_) = like {
            let mut comment = locked(comment.id).await?;
            update!(comment { likes_count += 1 }).await?;
        }

        Ok(())
    })
    .await?;

    announce(&comment).await
}

pub async fn destroy(Authenticated(user): Authenticated<User>, comment: Comment) -> laravel::Result<Redirect> {
    authorize(&user, &comment).await?;

    db::transaction_with_attempts(3, async |_| {
        let removed = CommentLike::query()
            .filter(CommentLike::comment_id.eq(comment.id) & CommentLike::user_id.eq(user.id))
            .delete()
            .await?;

        if removed > 0 {
            let mut comment = locked(comment.id).await?;
            update!(comment { likes_count -= 1 }).await?;
        }

        Ok(())
    })
    .await?;

    announce(&comment).await
}

/// Two likes at once wait for each other on MySQL and PostgreSQL. SQLite has no row locks: it lets
/// one transaction write at a time, and `transaction_with_attempts` retries the other...
async fn locked(comment_id: i64) -> laravel::Result<Comment> {
    Comment::query().lock_for_update().find_or_fail(comment_id).await
}

async fn authorize(user: &User, comment: &Comment) -> laravel::Result<()> {
    let task = Task::find_or_fail(comment.task_id).await?;

    user.authorize(TaskPolicy::view, &task).await?;

    Ok(())
}

async fn announce(comment: &Comment) -> laravel::Result<Redirect> {
    broadcast::event(CommentLikesChanged {
        task_id: comment.task_id,
    })
    .to_others()
    .await?;

    Ok(Redirect::back())
}
