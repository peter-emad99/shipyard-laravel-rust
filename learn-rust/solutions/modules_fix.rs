//! One possible solution for tests/modules_fix.rs.

mod reports {
    pub fn weekly() -> u32 {
        7
    }

    mod format {
        pub fn label(days: u32) -> String {
            format!("{days} days")
        }
    }

    pub use format::label;
}

use reports::label;

#[test]
fn reports_can_be_used_from_outside() {
    assert_eq!(reports::weekly(), 7);
    assert_eq!(label(7), "7 days");
}
