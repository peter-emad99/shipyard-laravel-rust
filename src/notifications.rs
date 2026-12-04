use laravel::mail::Mailable;
use laravel::model::create;
use laravel::notification;
use laravel::notification::{Mail, Receives, Selected};
use laravel::prelude::*;
use serde::{Deserialize, Serialize};

use crate::events::InboxUpdated;
use crate::http::handlers::{dashboard, tasks};
use crate::mail::{DueSoon, ReviewRequested, TaskAssignedEmail};
use crate::models::{InboxItem, Task, User};

/// A custom notification channel that writes to the `inbox_items` table and pings the user's
/// browser over a private broadcast channel...
#[derive(Clone, Copy)]
pub struct Inbox;

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct InboxMessage {
    pub title: String,
    pub body: String,
    pub url: Option<String>,
}

#[notification::channel(name = "inbox")]
impl Inbox {
    async fn send(user_id: i64, message: InboxMessage) -> laravel::Result<()> {
        create!(InboxItem {
            user_id,
            title: message.title,
            body: message.body,
            url: message.url,
        })
        .await?;

        InboxUpdated::for_user(user_id).await?.dispatch().await?;

        Ok(())
    }
}

impl Receives<Inbox> for User {
    fn route(&self) -> Option<i64> {
        Some(self.id)
    }
}

/// Mail plus an inbox entry, sent to whoever was just assigned a task...
pub struct TaskAssignedNotice {
    pub task_id: i64,
    pub task_title: String,
    pub project_name: String,
    pub assigner: String,
    pub url: String,
}

impl TaskAssignedNotice {
    pub fn new(task: Task, assigner: &User) -> laravel::Result<Self> {
        Ok(Self {
            url: route!(tasks::show, &task)?,
            task_id: task.id,
            project_name: task.project.name.clone(),
            task_title: task.title,
            assigner: assigner.name.clone(),
        })
    }
}

#[notification]
impl TaskAssignedNotice {
    fn mail(&self, user: &User) -> impl Mailable {
        TaskAssignedEmail {
            name: user.name.clone(),
            assigner: self.assigner.clone(),
            task_title: self.task_title.clone(),
            project_name: self.project_name.clone(),
            action_url: self.url.clone(),
        }
    }

    #[via(Inbox)]
    fn inbox(&self, _user: &User) -> InboxMessage {
        InboxMessage {
            title: format!("{} assigned you a task", self.assigner),
            body: format!("“{}” in {}", self.task_title, self.project_name),
            url: Some(self.url.clone()),
        }
    }
}

/// The morning reminder. Users who turned off the email digest only get the inbox entry...
pub struct DueSoonNotice {
    pub titles: Vec<String>,
}

#[notification]
impl DueSoonNotice {
    fn mail(&self, user: &User) -> laravel::Result<DueSoon> {
        Ok(DueSoon {
            name: user.name.clone(),
            titles: self.titles.clone(),
            action_url: route!(tasks::index)?,
        })
    }

    #[via(Inbox)]
    fn inbox(&self, _user: &User) -> InboxMessage {
        InboxMessage {
            title: "Tasks due tomorrow".into(),
            body: self.titles.join(", "),
            url: None,
        }
    }

    fn channels(&self, user: &User, channels: &mut Selected<Self, User>) {
        channels.add(Inbox);

        if user.preferences.digest {
            channels.add(Mail);
        }
    }
}

pub struct ReviewRequestedNotice {
    pub task_title: String,
    pub url: String,
    pub approve_url: String,
}

#[notification]
impl ReviewRequestedNotice {
    fn mail(&self, user: &User) -> impl Mailable {
        ReviewRequested {
            name: user.name.clone(),
            task_title: self.task_title.clone(),
            action_url: self.url.clone(),
            approve_url: self.approve_url.clone(),
        }
    }

    #[via(Inbox)]
    fn inbox(&self, _user: &User) -> InboxMessage {
        InboxMessage {
            title: "Review requested".into(),
            body: format!("“{}” is waiting for your review.", self.task_title),
            url: Some(self.url.clone()),
        }
    }
}

/// An inbox-only notice for one-off messages, such as an export finishing...
pub struct InboxNotice {
    pub message: InboxMessage,
}

impl InboxNotice {
    pub fn new(title: impl Into<String>, body: impl Into<String>, url: Option<String>) -> Self {
        Self {
            message: InboxMessage {
                title: title.into(),
                body: body.into(),
                url,
            },
        }
    }
}

#[notification]
impl InboxNotice {
    #[via(Inbox)]
    fn inbox(&self, _user: &User) -> InboxMessage {
        self.message.clone()
    }
}

pub fn dashboard_url() -> laravel::Result<String> {
    route!(dashboard::show)
}
