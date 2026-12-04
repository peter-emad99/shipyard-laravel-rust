//! Macros, for reading: this doesn’t compile. Fix the format string and derive what `assert_eq!` needs.
//! Run: cargo test --test macros_fix

struct Money(i64);

fn describe(cents: i64) -> String {
    let euros = cents / 100;
    format!("{eruos} euros")
}

#[test]
fn money_can_be_compared_and_printed() {
    assert_eq!(Money(100), Money(100));
    assert_eq!(describe(250), "2 euros");
}
