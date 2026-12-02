use laravel::auth::{Auth, EmailVerification};
use laravel::hash::Password;
use laravel::http::UploadedFile;
use laravel::inertia::{self, Page, props};
use laravel::model::update;
use laravel::prelude::*;
use laravel::storage;

use crate::models::User;

#[laravel::input]
#[validate(authenticated, form = "profile")]
pub struct UpdateProfile {
    #[validate(required, max_length(255))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(required, email, unique(User::email, ignore = user))]
    pub email: String,
    #[validate(image, max_kilobytes(2048))]
    pub avatar: Option<UploadedFile>,
}

#[laravel::input]
#[validate(authenticated, form = "delete")]
pub struct DeleteAccount {
    #[validate(required, current_password)]
    pub password: Password,
}

pub async fn edit(Authenticated(user): Authenticated<User>) -> Page {
    inertia::render(
        "Profile/Edit",
        props! {
            profile => user.summary(),
            has_api_token => user.api_token.is_some(),
            must_verify => user.email_verified_at.is_none(),
            preferences => &user.preferences,
        },
    )
}

pub async fn update(
    Authenticated(mut user): Authenticated<User>,
    verification: EmailVerification<User>,
    Valid(form): Valid<UpdateProfile>,
) -> laravel::Result<Redirect> {
    let email_changed = form.email != user.email;

    if let Some(avatar) = &form.avatar {
        let extension = avatar.extension().unwrap_or("png");
        let path = avatar
            .store_as(
                "avatars",
                format!("{}-{}.{extension}", user.id, laravel::now().timestamp().as_second()),
            )
            .disk("public")
            .await?;

        if let Some(old) = user.avatar_path.take() {
            storage::disk("public")?.delete(&old).await?;
        }

        update!(user {
            avatar_path: Some(path)
        })
        .await?;
    }

    update!(user {
        name: &form.name,
        email: &form.email
    })
    .await?;

    if email_changed {
        update!(user {
            email_verified_at: None::<laravel::time::Timestamp>
        })
        .await?;
        verification.send_link(&user).await?;
    }

    inertia::flash("toast", "Profile saved.")?;

    Ok(Redirect::back())
}

pub async fn destroy(
    auth: Auth<User>,
    Authenticated(user): Authenticated<User>,
    Valid(_form): Valid<DeleteAccount>,
) -> laravel::Result<Redirect> {
    auth.logout().await?;

    user.delete().await?;

    Ok(Redirect::to("/"))
}
