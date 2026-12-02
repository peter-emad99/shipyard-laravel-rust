use laravel::http::{Next, middleware};
use laravel::inertia;
use laravel::prelude::*;
use laravel::workflow::{Resume, Resumed};

use crate::http::handlers::tasks;
use crate::models::{Task, User};
use crate::workflows::ReviewDecision;

/// The “Approve” link in a review email. Extracting `Resume` checks the URL's signature and sends
/// the vote in it, before this runs...
pub async fn show(
    Params((task_id, _reviewer_id)): Params<(i64, i64)>,
    resume: Resume<ReviewDecision>,
) -> laravel::Result<Redirect> {
    let task = Task::find_or_fail(task_id).await?;

    inertia::flash(
        "toast",
        match resume.outcome {
            Resumed::NotFound => "This task isn't waiting for a review anymore.",
            _ => "Approval recorded.",
        },
    )?;

    Ok(redirect!(tasks::show, &task))
}

/// The signature proves who the link was made for, not who opened it...
#[middleware]
pub async fn only_the_reviewer(
    user: Authenticated<User>,
    Params((_task_id, reviewer_id)): Params<(i64, i64)>,
    request: Request,
    next: Next,
) -> laravel::Result<Response> {
    laravel::abort_unless(user.id == reviewer_id, 403)?;

    Ok(next.run(request).await)
}
