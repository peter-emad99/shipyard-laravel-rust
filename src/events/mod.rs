use laravel::event::Event;
use laravel::queue::Queueable;

/// Broadcast to everyone viewing a project whenever one of its tasks changes, so the page's
/// `live` props refresh...
#[derive(Event)]
#[event(broadcast(private = "projects.{project_id}"))]
pub struct TaskChanged {
    pub project_id: i64,
    pub task_id: i64,
    pub action: String,
}

/// Broadcast to one user when a notification lands in their inbox...
#[derive(Event)]
#[event(broadcast(private = "users.{user_id}"))]
pub struct InboxUpdated {
    pub user_id: i64,
}

#[derive(Event, Queueable)]
pub struct TaskAssigned {
    pub task_id: i64,
    pub assignee_id: i64,
    pub assigned_by: i64,
}

#[derive(Event, Queueable)]
pub struct TaskCompleted {
    pub task_id: i64,
    pub completed_by: i64,
}
