//! Modules, crates and Cargo.
//! Run: cargo test --test modules

mod billing {
    /// 1. Public: `Invoice`, its field and `total`. Private: `cents_for`. Sum the lines in cents.
    pub struct Invoice {
        pub lines: Vec<u32>,
    }

    pub fn total(invoice: &Invoice) -> u32 {
        todo!("map each line through cents_for, then sum: {}", invoice.lines.len())
    }

    fn cents_for(line: u32) -> u32 {
        line * 100
    }

    pub mod tax {
        /// 2. A child module can use its parent's private items through `super::`.
        pub fn with_tax(invoice: &super::Invoice) -> u32 {
            todo!("use super::total: {}", invoice.lines.len())
        }
    }
}

/// 3. `pub use` re-exports, so callers write `shop::Email`, not `shop::email::Email`.
mod shop {
    mod email {
        pub struct Email(String);

        impl Email {
            /// 4. The field is private, so this is the only way to get an Email: check for '@'.
            pub fn parse(text: &str) -> Option<Email> {
                todo!("{text}")
            }

            pub fn as_str(&self) -> &str {
                &self.0
            }
        }
    }

    pub use email::Email;
}

#[test]
fn public_items_are_reachable() {
    let invoice = billing::Invoice { lines: vec![1, 2] };
    assert_eq!(billing::total(&invoice), 300);
    assert_eq!(billing::tax::with_tax(&invoice), 360);
}

#[test]
fn a_private_field_forces_the_constructor() {
    assert_eq!(
        shop::Email::parse(" ada@example.com ").map(|e| e.as_str().to_owned()),
        Some("ada@example.com".to_owned())
    );
    assert!(shop::Email::parse("ada").is_none());
}
