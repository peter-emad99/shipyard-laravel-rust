use app::models::User;
use laravel::testing::prelude::*;

#[laravel::test]
async fn users_can_log_in(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/login")
        .form([("email", user.email.as_str()), ("password", "password")])
        .await
        .assert_redirect_to("/dashboard")
        .assert_authenticated_as(&user);

    Ok(())
}

#[laravel::test]
async fn a_wrong_password_keeps_you_a_guest(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/login")
        .from("/login")
        .form([("email", user.email.as_str()), ("password", "nope")])
        .await
        .assert_guest();

    Ok(())
}

#[laravel::test]
async fn registration_requires_accepting_the_terms(app: Application) {
    app.post("/register")
        .from("/register")
        .json(json!({
            "name": "Taylor",
            "email": "taylor@example.com",
            "password": "secret123",
            "password_confirmation": "secret123",
            "terms": false,
        }))
        .await
        .assert_invalid_messages(&[("terms", "accept the terms")]);
}

#[laravel::test]
async fn unverified_users_are_sent_to_verify_their_email(app: Application) -> laravel::Result<()> {
    let user = User::factory().unverified().create().await?;

    app.get("/dashboard")
        .acting_as(&user)
        .await
        .assert_redirect_to("/verify-email");

    Ok(())
}

#[laravel::test]
async fn the_comparison_is_public(app: Application) {
    app.get("/compare").await.assert_inertia().component("Compare/Index");
}

#[laravel::test]
async fn the_rust_reference_is_public(app: Application) {
    app.get("/rust/reference")
        .await
        .assert_inertia()
        .component("Rust/Reference");
    app.get("/language").await.assert_redirect_to("/rust/reference");
}

#[laravel::test]
async fn the_lessons_are_public(app: Application) {
    app.get("/rust").await.assert_inertia().component("Rust/Index");
    app.get("/rust/ownership").await.assert_inertia().component("Rust/Show");
    app.get("/rust/reading").await.assert_inertia().component("Rust/Show");
    app.get("/rust/tours").await.assert_inertia().component("Rust/Tours");
    app.get("/rust/unknown").await.assert_not_found();
}

#[laravel::test]
async fn the_learning_hub_is_public(app: Application) {
    app.get("/learn").await.assert_inertia().component("Learn/Index");
    app.get("/learn/inertia")
        .await
        .assert_inertia()
        .component("Learn/Inertia");
}
