use laravel::feature::flag;
use laravel::lottery::Lottery;

use crate::models::User;

/// The drag-and-drop Kanban board. Admins always get it; everyone else gets a stored coin flip,
/// so each user keeps the same answer once it's drawn...
#[flag]
pub fn kanban_board(user: &User) -> bool {
    user.is_admin || Lottery::odds(1, 2).draw()
}

/// Dashboard insights computed concurrently with `laravel::task`...
#[flag]
pub fn dashboard_insights(user: &User) -> bool {
    user.email_verified_at.is_some()
}

/// An application-wide banner that admins switch on from the Features page...
#[flag]
pub fn maintenance_banner() -> bool {
    false
}
