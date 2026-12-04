use laravel::broadcast::Channel;
use laravel::feature;
use laravel::inertia::{self, Props, props};
use laravel::prelude::*;
use serde_json::json;

use crate::events::InboxUpdated;
use crate::features;
use crate::models::{InboxItem, User};

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        let user: Option<User> = request.user().await?;
        let session = request.session()?.clone();

        let auth = json!({
            "user": user.as_ref().map(User::summary),
            "is_admin": user.as_ref().is_some_and(|user| user.is_admin),
            "verified": user.as_ref().is_some_and(|user| user.email_verified_at.is_some()),
            "preferences": user.as_ref().map(|user| &user.preferences),
        });

        let mut flags = match &user {
            Some(user) => user.features().all().await?,
            None => Default::default(),
        };
        flags.insert(
            "maintenance_banner".into(),
            json!(feature::active(features::maintenance_banner).await?),
        );

        Ok(props! {
            // `always`: partial reloads (`only: ["tasks"]`) still carry it, so a flag an admin flips
            // reaches open pages on their next poll or live reload, not only on the next full visit.
            features => inertia::always(flags),
            name => laravel::config().app.name.clone(),
            auth => auth,
            status => session.get::<String>("status"),
            if let Some(user) = &user {
                unread => {
                    let user_id = user.id;

                    inertia::lazy(async move || InboxItem::unread_count(user_id).await)
                        .live(inertia::on_channel::<InboxUpdated>(Channel::private(format!("users.{user_id}"))?))
                },
                recent_projects => inertia::lazy(async move || {
                    session.get::<Vec<serde_json::Value>>("recent_projects").unwrap_or_default()
                }),
            }
        })
    }

    fn error_page(&self) -> Option<&str> {
        Some("Error")
    }

    fn configure(&self, config: inertia::Config) -> inertia::Config {
        config.encrypt_history(true)
    }
}
