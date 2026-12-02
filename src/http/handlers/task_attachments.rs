use laravel::http::UploadedFile;
use laravel::inertia;
use laravel::model::create;
use laravel::prelude::*;
use laravel::storage::{self, FileResponse};
use laravel::task;
use laravel::validation::invalid;

use crate::models::{Attachment, Task, TaskPolicy, User};
use crate::services::FileScanner;
use crate::support::AttachmentFile;

#[laravel::input]
#[validate(authorize(TaskPolicy::update, route("task")), form = "attachment")]
pub struct NewAttachment {
    #[validate(bail, required, max_kilobytes(10240), AttachmentFile)]
    pub file: UploadedFile,
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    task: Task,
    scanner: Inject<dyn FileScanner>,
    Valid(input): Valid<NewAttachment>,
) -> laravel::Result<Redirect> {
    if !scanner.is_safe(&input.file).await? {
        invalid!(file => "The file didn't pass the virus scan.");
    }

    let name = match input.file.client_name() {
        "" => "attachment".to_owned(),
        name => name.to_owned(),
    };
    let size = input.file.size() as i64;
    let path = input.file.store(format!("attachments/{}", task.id)).await?;

    create!(Attachment {
        task: &task,
        user: &user,
        name: &name,
        path,
        size
    })
    .await?;

    inertia::flash("toast", format!("Uploaded {name}."))?;

    Ok(Redirect::back())
}

/// Streams a private attachment from the default (non-public) disk after checking access...
pub async fn show(Authenticated(user): Authenticated<User>, attachment: Attachment) -> laravel::Result<FileResponse> {
    let task = Task::find_or_fail(attachment.task_id).await?;

    user.authorize(TaskPolicy::view, &task).await?;

    Ok(storage::download(&attachment.path)?.name(&attachment.name))
}

pub async fn destroy(Authenticated(user): Authenticated<User>, attachment: Attachment) -> laravel::Result<Redirect> {
    let task = Task::find_or_fail(attachment.task_id).await?;

    user.authorize(TaskPolicy::update, &task).await?;

    let path = attachment.path.clone();

    attachment.delete().await?;

    // Nobody waits for the disk. If it fails, the worst that's left is a file no page links to...
    task::background(async move { storage::delete(&path).await })?;

    Ok(Redirect::back())
}
