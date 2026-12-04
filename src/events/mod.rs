use laravel::broadcast::{Broadcast, Channel};
use laravel::event::Event;
use laravel::queue::Queueable;
use serde_json::{Value, json};

use crate::actions::project_stats::ProjectStats;
use crate::models::CommentEntry;

/// Broadcast whenever a task changes, so `live` props refresh and other viewers see who did what.
/// A deleted task has no page to refresh, so it only reaches its project's channel...
#[derive(Event)]
#[event(broadcast)]
pub struct TaskChanged {
    pub project_id: i64,
    pub task_id: i64,
    pub action: String,
    pub actor_id: Option<i64>,
    pub actor: Option<String>,
    pub summary: Option<String>,
}

impl Broadcast for TaskChanged {
    fn broadcast_on(&self) -> laravel::Result<Vec<Channel>> {
        let mut channels = vec![Channel::private(format!("projects.{}", self.project_id))?];

        if self.action != "deleted" {
            channels.push(Channel::private(format!("tasks.{}", self.task_id))?);
        }

        Ok(channels)
    }
}

/// Tells anyone on the task's own page that it's gone. That page's live props listen for
/// `TaskChanged`, so they don't try to reload a missing task...
#[derive(Event)]
#[event(broadcast(private = "tasks.{task_id}"))]
pub struct TaskDeleted {
    pub task_id: i64,
    pub actor_id: Option<i64>,
    pub actor: Option<String>,
}

/// Carries the whole comment, so open pages add it to their list without a request...
#[derive(Event)]
#[event(broadcast(private = "tasks.{task_id}"))]
pub struct CommentPosted {
    pub task_id: i64,
    pub comment: CommentEntry,
}

#[derive(Event)]
#[event(broadcast(private = "tasks.{task_id}"))]
pub struct CommentDeleted {
    pub task_id: i64,
    pub comment_id: i64,
}

/// Broadcast when the project itself or its members change...
#[derive(Event)]
#[event(broadcast(private = "projects.{project_id}"))]
pub struct ProjectChanged {
    pub project_id: i64,
    pub actor_id: Option<i64>,
    pub actor: Option<String>,
    pub summary: Option<String>,
}

/// Who liked a comment differs per viewer, so it only tells each page to fetch its own `likes`...
#[derive(Event)]
#[event(broadcast)]
pub struct CommentLikesChanged {
    pub task_id: i64,
}

impl Broadcast for CommentLikesChanged {
    fn broadcast_on(&self) -> laravel::Result<Vec<Channel>> {
        Ok(vec![Channel::private(format!("tasks.{}", self.task_id))?])
    }
}

/// Carries the new value of the `stats` prop, so every open project page updates without asking the
/// server. Everyone on the channel gets the same payload, and all members may see these numbers...
#[derive(Event)]
#[event(broadcast)]
pub struct ProjectStatsRefreshed {
    pub project_id: i64,
    pub stats: ProjectStats,
}

impl Broadcast for ProjectStatsRefreshed {
    fn broadcast_on(&self) -> laravel::Result<Vec<Channel>> {
        Ok(vec![Channel::private(format!("projects.{}", self.project_id))?])
    }

    fn broadcast_props(&self) -> laravel::Result<Value> {
        Ok(json!({ "stats": self.stats }))
    }
}

/// Broadcast to one user when a notification lands in their inbox. It carries the new `unread`
/// count, so the bell updates without a reload. The channel is private to that user...
#[derive(Event)]
#[event(broadcast)]
pub struct InboxUpdated {
    pub user_id: i64,
    pub unread: u64,
}

impl InboxUpdated {
    pub async fn for_user(user_id: i64) -> laravel::Result<Self> {
        Ok(Self {
            user_id,
            unread: crate::models::InboxItem::unread_count(user_id).await?,
        })
    }
}

impl Broadcast for InboxUpdated {
    fn broadcast_on(&self) -> laravel::Result<Vec<Channel>> {
        Ok(vec![Channel::private(format!("users.{}", self.user_id))?])
    }

    fn broadcast_props(&self) -> laravel::Result<Value> {
        Ok(json!({ "unread": self.unread }))
    }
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
