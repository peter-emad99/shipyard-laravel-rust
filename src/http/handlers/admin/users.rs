use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde::Serialize;

use crate::models::User;

#[laravel::query]
#[derive(Serialize)]
pub struct UserFilters {
    #[validate(max_length(100))]
    pub search: Option<String>,
}

pub async fn index(Query(filters): Query<UserFilters>) -> laravel::Result<Page> {
    let users = User::query()
        .filter(
            filters
                .search
                .as_ref()
                .map(|term| User::name.contains(term) | User::email.contains(term)),
        )
        .with_count((User::projects, User::assigned_tasks))
        .order_by(User::name)
        .order_by(User::id)
        .paginate(10)
        .await?
        .appends(&filters)
        .on_each_side(1);

    Ok(inertia::render("Admin/Users", props! { users, filters }))
}
