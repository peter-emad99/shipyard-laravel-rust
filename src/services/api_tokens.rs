use laravel::auth::RequestGuard;
use laravel::container::singleton;
use laravel::prelude::*;
use laravel::str;
use sha2::{Digest, Sha256};

use crate::models::User;

/// A stateless guard for the JSON API: `Authorization: Bearer <token>` finds the user whose
/// stored SHA-256 hash matches. Only the hash is stored, so a database leak reveals no tokens...
#[singleton]
pub struct ApiTokens;

impl ApiTokens {
    /// Returns a fresh plain-text token and the hash to store for it...
    pub fn generate() -> (String, String) {
        let token = format!("shp_{}", str::random(40));
        let hash = Self::hash(&token);

        (token, hash)
    }

    pub fn hash(token: &str) -> String {
        hex::encode(Sha256::digest(token.as_bytes()))
    }
}

impl RequestGuard for ApiTokens {
    type User = User;

    async fn user(&self, request: &Request) -> laravel::Result<Option<User>> {
        let Some(token) = request.bearer_token() else {
            return Ok(None);
        };

        User::first_where(User::api_token.eq(Self::hash(token))).await
    }
}
