use laravel::auth::Authenticate;
use laravel::http::middleware::Throttle;
use laravel::prelude::*;
use serde_json::json;

use crate::http::handlers::api;
use crate::services::ApiTokens;

pub fn routes(route: &mut Router) {
    route.get("/version", async || Json(json!({ "laravel": laravel::VERSION })));

    route
        .middleware(Authenticate::via::<ApiTokens>())
        .middleware(Throttle::per_minute(60).bucket("api"))
        .group(|route| {
            route.get("/me", api::me::show);
            route.get("/tasks", api::tasks::index);
            route.post("/tasks/{task}/completion", api::task_completions::store);
        });
}
