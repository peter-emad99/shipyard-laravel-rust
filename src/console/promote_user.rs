use laravel::console::{Console, command};
use laravel::model::update;

use crate::models::User;

/// Make a user an administrator (they can then open /admin/features).
#[command("users:promote")]
pub async fn promote_user(
    /// The user's email address. You'll be asked for it when it's missing.
    email: Option<String>,
    console: &mut Console,
) -> laravel::Result<u8> {
    let email = match email {
        Some(email) => email,
        None => {
            let emails = User::query().pluck(User::email).await?;

            console
                .ask("Which user?")
                .autocomplete(move |input: &str| {
                    emails
                        .iter()
                        .filter(|email| email.starts_with(input))
                        .cloned()
                        .collect()
                })
                .required(true)
                .await?
        }
    };

    let Some(mut user) = User::first_where(User::email.eq(&email)).await? else {
        console.error(format!("No user has the email {email}."));
        return Ok(1);
    };

    if !console
        .confirm(format!("Make {} an administrator?", user.name))
        .default(true)
        .await?
    {
        return Ok(0);
    }

    update!(user { is_admin: true }).await?;

    console.success(format!("{} is now an administrator.", user.name));

    Ok(0)
}
