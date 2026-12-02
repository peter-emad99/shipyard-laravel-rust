/// Returned when someone tries to change an archived project. `src/app.rs` maps it to a
/// `423 Locked` response that renders the `Errors/ProjectArchived` Inertia page...
#[derive(Debug, thiserror::Error)]
#[error("“{name}” is archived. Restore it before making changes.")]
pub struct ProjectArchived {
    pub name: String,
}
