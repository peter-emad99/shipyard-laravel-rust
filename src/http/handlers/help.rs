use laravel::inertia::{self, HttpResponse};

/// External URLs can't be followed by an Inertia XHR visit, so `inertia::location` tells the
/// client to do a full browser navigation instead...
pub async fn show() -> laravel::Result<HttpResponse> {
    inertia::location("https://inertiajs.com/docs/v3")
}
