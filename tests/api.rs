use app::models::User;
use app::services::ApiTokens;
use laravel::model::update;
use laravel::testing::prelude::*;

#[laravel::test]
async fn the_api_reports_laravels_version(app: Application) {
    app.get("/api/version")
        .await
        .assert_ok()
        .assert_json(json!({ "laravel": laravel::VERSION }));
}

#[laravel::test]
async fn the_api_rejects_requests_without_a_token(app: Application) {
    app.get("/api/me")
        .header("accept", "application/json")
        .await
        .assert_unauthorized();
}

#[laravel::test]
async fn a_personal_token_authenticates_api_requests(app: Application) -> laravel::Result<()> {
    let mut user = User::factory().create().await?;
    let (token, hash) = ApiTokens::generate();

    update!(user { api_token: Some(hash) }).await?;

    app.get("/api/me")
        .header("authorization", format!("Bearer {token}"))
        .await
        .assert_ok()
        .assert_json(json!({ "id": user.id, "name": user.name, "email": user.email, "avatar_url": null }));

    Ok(())
}
