//! Modules, crates and Cargo: this doesn’t compile. Make the right items `pub` (and only those), and re-export `label` from `reports` with `pub use`.
//! Run: cargo test --test modules_fix

mod reports {
    fn weekly() -> u32 {
        7
    }

    mod format {
        pub fn label(days: u32) -> String {
            format!("{days} days")
        }
    }
}

use reports::label;

#[test]
fn reports_can_be_used_from_outside() {
    assert_eq!(reports::weekly(), 7);
    assert_eq!(label(7), "7 days");
}
