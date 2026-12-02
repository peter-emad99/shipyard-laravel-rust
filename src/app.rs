use laravel::feature::ShareFeatures;
use laravel::foundation::ApplicationBuilder;
use laravel::head::{Head, OgType, Robots};
use laravel::inertia::props;
use laravel::prelude::*;
use laravel::rate_limit::TooManyAttempts;
use laravel::validation::PasswordRule;
use laravel::{Application, inertia, model};
use serde_json::json;

use crate::http::middleware::{HandleInertiaRequests, add_server_timing};
use crate::models::User;
use crate::routes;
use crate::support::ProjectArchived;

pub fn configure() -> ApplicationBuilder {
    Application::configure()
        .with_migrations(laravel::db::migrations!("database/migrations"))
        .with_schema(laravel::db::schema!("database/schema"))
        .with_auth(|auth, _| {
            auth.session::<model::Users<User>>();
        })
        .with_services(|app| {
            app.instance(PasswordRule::min(8).letters().numbers());
        })
        .with_routing(|routing, config| {
            if config.app.debug {
                routing.web(routes::web::debug_routes);
            }

            routing
                .web(routes::web::routes)
                .api(routes::api::routes)
                .channels(routes::channels::routes)
                .health("/up");
        })
        .with_middleware(|middleware, config| {
            if config.app.debug {
                middleware.append(add_server_timing);
            }

            middleware.web(|web| {
                web.append(inertia::middleware(HandleInertiaRequests))
                    .append(ShareFeatures::<User>::new());
            });
        })
        .with_head(|head, config| {
            head.defaults(
                Head::new()
                    .title_template(format!("%s · {}", config.app.name))
                    .description("A team task tracker that tours every feature of Laravel for Rust and Inertia.")
                    .og_type(OgType::Website)
                    .og_site_name(&config.app.name),
            );

            head.errors(Head::new().robots([Robots::NoIndex, Robots::Follow]));
        })
        .with_errors(|errors, _| {
            errors
                .status::<ProjectArchived>(423)
                .render(|error: &ProjectArchived, request, status| {
                    if request.wants_json() {
                        return Some((status, Json(json!({ "message": error.to_string() }))).into_response());
                    }

                    let page = request
                        .inertia()?
                        .render("Errors/ProjectArchived", props! { message => error.to_string() });

                    Some((status, page).into_response())
                });

            errors.render(|error: &TooManyAttempts, request, status| {
                let seconds = error.retry_after().as_secs().max(1);

                Some(
                    request
                        .inertia()?
                        .render("Errors/TooManyAttempts", props! { seconds })
                        .with_status(status)
                        .into_response(),
                )
            });

            errors.respond(|response, _error, request| {
                if response.status() == 419 && request.header("X-Inertia").is_some() {
                    return Redirect::back()
                        .status(303)
                        .with("status", "The page expired. Please try again.")
                        .into_response();
                }

                response
            });
        })
}

pub fn create() -> Application {
    configure().create()
}
