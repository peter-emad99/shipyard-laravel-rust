use laravel::context;

const KEY: &str = "actor_id";

/// Remembers who is acting for the rest of this request, so listeners can name them. Jobs
/// dispatched from it start with the same value...
pub fn set(user_id: i64) {
    context::add_hidden(KEY, user_id);
}

pub fn id() -> Option<i64> {
    context::get_hidden(KEY)
}
