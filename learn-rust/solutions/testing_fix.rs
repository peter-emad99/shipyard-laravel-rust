//! One possible solution for tests/testing_fix.rs.

#[derive(Debug, PartialEq)]
struct Hours(u32);

fn parse(text: &str) -> Result<Hours, String> {
    text.parse().map(Hours).map_err(|_| "not a number".to_string())
}

#[test]
fn parses() -> Result<(), String> {
    let hours = parse("8")?;
    assert_eq!(hours, Hours(8));
    Ok(())
}
