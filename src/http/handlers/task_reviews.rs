use laravel::inertia;
use laravel::prelude::*;
use laravel::workflow::{self, Resumed};

use crate::models::{Task, TaskPolicy, User};
use crate::workflows::{ReviewDecision, decision};

#[laravel::input]
#[validate(authorize(TaskPolicy::review, route("task")), form = "review")]
pub struct Review {
    #[validate(required, one_of("approve", "changes"))]
    pub decision: String,
    #[validate(required_if(decision, "changes"), max_length(500))]
    pub note: Option<String>,
}

/// Resumes the suspended `ReviewTask` workflow run with a reviewer's decision...
pub async fn store(
    Authenticated(user): Authenticated<User>,
    task: Task,
    Valid(review): Valid<Review>,
) -> laravel::Result<Redirect> {
    let outcome = match review.decision.as_str() {
        "approve" => ReviewDecision::Approved { reviewer_id: user.id },
        _ => ReviewDecision::ChangesRequested {
            reviewer_id: user.id,
            note: review.note.unwrap_or_default(),
        },
    };

    if workflow::resume(decision(task.id), outcome).await? == Resumed::NotFound {
        inertia::flash("toast", "This task isn't waiting for a review anymore.")?;

        return Ok(Redirect::back());
    }

    inertia::flash("toast", "Decision recorded. The review workflow takes it from here.")?;

    Ok(Redirect::back())
}
