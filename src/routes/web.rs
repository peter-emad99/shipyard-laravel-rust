use laravel::auth::{Authenticate, RedirectIfAuthenticated, RequireVerifiedEmail};
use laravel::feature::RequireFeature;
use laravel::head::{Head, Robots};
use laravel::http::MiddlewareGroup;
use laravel::http::middleware::{CacheHeaders, Throttle};
use laravel::prelude::*;
use laravel::routing::resource;

use crate::features;
use crate::http::handlers::auth::{email_verification, new_password, password_reset_link, registration, session};
use crate::http::handlers::{
    admin, api_tokens, comment_likes, dashboard, help, mail_previews, notifications, other_sessions, password,
    preferences, profile, project_archives, project_board, project_exports, project_members, project_tasks, projects,
    read_notifications, reports, search, task_approvals, task_attachments, task_checklists, task_comments,
    task_completions, task_copies, task_reviews, tasks, welcome,
};
use crate::http::middleware::{ensure_admin, remember_actor};

pub fn verified() -> MiddlewareGroup {
    MiddlewareGroup::new()
        .with(Authenticate)
        .with(RequireVerifiedEmail)
        .with(remember_actor)
}

/// Their ids and titles in `resources/js/learn/outline.ts`...
const LESSONS: [(&str, &str); 15] = [
    ("syntax", "Syntax: read any line"),
    ("modules", "Modules, crates and Cargo"),
    ("running", "How a program runs"),
    ("memory", "Values and memory"),
    ("ownership", "Ownership and borrowing"),
    ("iterators", "Iterators and closures"),
    ("lifetimes", "Lifetimes"),
    ("types", "Types as design"),
    ("errors", "Errors as values"),
    ("traits", "Traits and generics"),
    ("macros", "Macros, for reading"),
    ("idioms", "Idiomatic Rust"),
    ("async", "Async and shared state"),
    ("testing", "Testing"),
    ("reading", "Reading a codebase you didn’t write"),
];

pub fn routes(route: &mut Router) {
    route
        .get("/", welcome::show)
        .with_head(Head::new().exact_title("Shipyard · Laravel for Rust tour"));

    route
        .inertia("/about", "About")
        .with_head(Head::new().title("About"))
        .middleware(CacheHeaders::new().public().max_age(5.minutes()));
    route
        .inertia("/learn", "Learn/Index")
        .with_head(Head::new().title("Learning hub"));
    route
        .inertia("/learn/inertia", "Learn/Inertia")
        .with_head(Head::new().title("Inertia, concept by concept"));
    route
        .inertia("/compare", "Compare/Index")
        .with_head(Head::new().title("Laravel PHP and Rust"));
    route
        .inertia("/rust", "Rust/Index")
        .with_head(Head::new().title("Learn Rust"));
    route
        .inertia("/rust/tours", "Rust/Tours")
        .with_head(Head::new().title("Code tours"));
    route
        .inertia("/rust/reference", "Rust/Reference")
        .with_head(Head::new().title("Rust reference"));
    for (id, title) in LESSONS {
        route
            .inertia(&format!("/rust/{id}"), "Rust/Show")
            .with_head(Head::new().title(title));
    }
    route.get("/help", help::show);
    route.permanent_redirect("/docs", "/learn");
    route.permanent_redirect("/language", "/rust/reference");

    guest_routes(route);
    account_routes(route);
    app_routes(route);
    admin_routes(route);

    route.fallback(async || laravel::abort(404));
}

/// Registered only in debug mode (see `src/app.rs`): renders mailables in the browser...
pub fn debug_routes(route: &mut Router) {
    route.prefix("/mail-preview").middleware(Authenticate).group(|route| {
        route.get("/welcome", mail_previews::welcome);
        route.get("/due-soon", mail_previews::due_soon);
    });
}

fn guest_routes(route: &mut Router) {
    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/register", registration::create);
        route
            .post("/register", registration::store)
            .middleware(Throttle::per_minute(10).bucket("register"));

        route.get("/login", session::create);
        route.post("/login", session::store);

        route.get("/forgot-password", password_reset_link::create);
        route
            .post("/forgot-password", password_reset_link::store)
            .middleware(Throttle::per_minute(3).bucket("password-reset"));
        route.get("/reset-password/{token}", new_password::create);
        route.post("/reset-password", new_password::store);
    });
}

fn account_routes(route: &mut Router) {
    route.middleware(Authenticate).group(|route| {
        route.post("/logout", session::destroy);

        route.get("/verify-email", email_verification::show);
        route
            .post("/verify-email", email_verification::store)
            .middleware(Throttle::per_minute(6).bucket("verification-resend"));
        route
            .get("/verify-email/{id}/{hash}", email_verification::verify)
            .middleware(Throttle::per_minute(6).bucket("verification-verify"));

        route
            .get("/profile", profile::edit)
            .with_head(Head::new().title("Profile"));
        route.post("/profile", profile::update);
        route.delete("/profile", profile::destroy);
        route.put("/password", password::update);
        route.delete("/other-sessions", other_sessions::destroy);
        route.patch("/preferences", preferences::update);
        route
            .post("/api-token", api_tokens::store)
            .middleware(Throttle::per_minute(5).bucket("api-token"));
        route.delete("/api-token", api_tokens::destroy);
    });
}

fn app_routes(route: &mut Router) {
    route
        .middleware(verified())
        .with_head(Head::new().robots(Robots::None))
        .group(|route| {
            route
                .get("/dashboard", dashboard::show)
                .with_head(Head::new().title("Dashboard"));

            resource!(projects::{index, show, store, edit, update, destroy});
            route.post("/projects/{project}/archive", project_archives::store);
            route.delete("/projects/{project}/archive", project_archives::destroy);
            route.get("/projects/{project}/members", project_members::index);
            route.post("/projects/{project}/members", project_members::store);
            route.delete("/projects/{project}/members/{member}", project_members::destroy);
            route.get("/projects/{project}/tasks", project_tasks::index);
            route.post("/projects/{project}/tasks", project_tasks::store);
            route.get("/projects/{project}/export", project_exports::show);
            route
                .post("/projects/{project}/export", project_exports::store)
                .middleware(Throttle::per_minute(2).bucket("exports"));
            route.get("/projects/{project}/board", project_board::show).middleware(
                RequireFeature::new(features::kanban_board).otherwise(async || {
                    inertia_flash_redirect("The Kanban board is behind a feature flag you don't have yet.")
                }),
            );

            resource!(tasks::{index, show, update, destroy});
            route.post("/tasks/{task}/completion", task_completions::store);
            route.delete("/tasks/{task}/completion", task_completions::destroy);
            route.post("/tasks/{task}/review", task_reviews::store);
            route.put("/tasks/{task}/checklist", task_checklists::update);
            route
                .get("/tasks/{task}/approvals/{reviewer}", task_approvals::show)
                .middleware(task_approvals::only_the_reviewer);
            route
                .post("/tasks/{task}/comments", task_comments::store)
                .middleware(Throttle::per_minute(10).bucket("comments"));
            route.delete("/comments/{comment}", task_comments::destroy);
            route.post("/comments/{comment}/like", comment_likes::store);
            route.delete("/comments/{comment}/like", comment_likes::destroy);
            route.post("/tasks/{task}/copies", task_copies::store);
            route.post("/tasks/{task}/attachments", task_attachments::store);
            route.get("/attachments/{attachment}", task_attachments::show);
            route.delete("/attachments/{attachment}", task_attachments::destroy);

            route
                .get("/notifications", notifications::index)
                .with_head(Head::new().title("Inbox"));
            route.post("/notifications/read", read_notifications::store);

            route
                .get("/reports", reports::index)
                .with_head(Head::new().title("Reports"));

            route
                .get("/search", search::index)
                .with_head(Head::new().title("Search"));
        });
}

fn admin_routes(route: &mut Router) {
    route
        .prefix("/admin")
        .middleware(verified())
        .middleware(ensure_admin)
        .group(|route| {
            route
                .get("/features", admin::features::index)
                .with_head(Head::new().title("Feature flags"));
            route.put("/features", admin::features::update);
            route
                .get("/users", admin::users::index)
                .with_head(Head::new().title("Users"));
        });
}

fn inertia_flash_redirect(message: &str) -> Redirect {
    Redirect::back().with("status", message.to_owned())
}
