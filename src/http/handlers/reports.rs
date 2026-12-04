use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde_json::json;

use crate::models::{Project, User};
use crate::reports;

/// Each panel is one query from `src/reports.rs`, deferred so the page paints first...
pub async fn index(Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let project_ids = user
        .projects()
        .query()
        .filter(Project::active())
        .select_column(Project::id);

    let user_id = user.id;
    let (for_leaderboard, for_throughput, for_activity, for_attention) = (
        project_ids.clone(),
        project_ids.clone(),
        project_ids.clone(),
        project_ids.clone(),
    );

    Ok(inertia::render(
        "Reports/Index",
        props! {
            throughput => inertia::defer(async move || reports::daily_throughput(for_throughput).await).group("charts"),
            trend => inertia::defer(async move || reports::trend(project_ids).await).group("charts"),
            workload => inertia::defer(async move || reports::workload(user_id).await).group("charts"),
            leaderboard => inertia::defer(async move || reports::leaderboard(for_leaderboard).await).group("lists"),
            attention => inertia::defer(async move || reports::needs_attention(for_attention).await).group("lists"),
            latest_activity => inertia::defer(async move || latest_activity(for_activity).await).group("lists"),
        },
    )
    // Signed-in, never indexed, and every panel is deferred: SSR would only render skeletons.
    .without_ssr())
}

async fn latest_activity(project_ids: laravel::db::Builder) -> laravel::Result<Vec<serde_json::Value>> {
    let rows = reports::latest_activity(project_ids).await?;

    Ok(rows
        .into_iter()
        .map(|row| {
            json!({
                "name": row.name,
                "slug": row.slug,
                "color": row.color,
                "description": row.description,
                "user": row.user_name,
                "when": row.happened_at.map(|at| at.for_humans()),
            })
        })
        .collect())
}
