use laravel::broadcast::{Channels, Member};
use laravel::prelude::*;
use serde_json::json;

use crate::models::{Project, User};

pub fn routes(channel: &mut Channels) {
    channel.private("projects.{project}", project_member);
    channel.presence("projects.{project}.viewers", project_viewer);
    channel.private("users.{user}", own_channel);
}

async fn project_member(Params(project_id): Params<i64>, user: Authenticated<User>) -> laravel::Result<bool> {
    let Some(project) = Project::find(project_id).await? else {
        return Ok(false);
    };

    Ok(user.is_admin || project.role_of(&user).await?.is_some())
}

/// Presence channels return the member's public details, which every other viewer receives...
async fn project_viewer(Params(project_id): Params<i64>, user: Authenticated<User>) -> laravel::Result<Option<Member>> {
    if !project_member(Params(project_id), user.clone()).await? {
        return Ok(None);
    }

    Ok(Some(Member::new(user.id.to_string(), json!(user.summary()))?))
}

async fn own_channel(Params(user_id): Params<i64>, user: Authenticated<User>) -> bool {
    user.id == user_id
}
