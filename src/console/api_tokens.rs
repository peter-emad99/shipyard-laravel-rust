use laravel::console::{Console, command};
use laravel::model::update;

use crate::models::User;
use crate::services::ApiTokens;

/// Issue an API token for a user and print it once.
#[command("api-tokens:issue")]
pub async fn issue_api_token(
    /// The user's email address.
    email: String,
    console: &mut Console,
) -> laravel::Result<u8> {
    let Some(mut user) = User::first_where(User::email.eq(&email)).await? else {
        console.error(format!("No user has the email {email}."));
        return Ok(1);
    };

    let (token, hash) = ApiTokens::generate();

    update!(user { api_token: Some(hash) }).await?;

    console.note(
        "API token",
        format!("{token}\n\ncurl -H \"Authorization: Bearer {token}\" http://localhost:8000/api/me"),
    );

    Ok(0)
}
