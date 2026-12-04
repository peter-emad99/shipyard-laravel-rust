//! Testing: this doesn’t compile. Make `assert_eq!` able to print `Hours`, and let the test use `?`.
//! Run: cargo test --test testing_fix

#[derive(PartialEq)]
struct Hours(u32);

fn parse(text: &str) -> Result<Hours, String> {
    text.parse().map(Hours).map_err(|_| "not a number".to_string())
}

#[test]
fn parses() {
    let hours = parse("8")?;
    assert_eq!(hours, Hours(8));
}
