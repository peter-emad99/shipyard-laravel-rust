//! One possible solution for tests/testing.rs.

/// The code under test.
fn slug(name: &str) -> String {
    name.trim().to_lowercase().split_whitespace().collect::<Vec<_>>().join("-")
}

fn parse_hours(text: &str) -> Result<u32, String> {
    let hours: u32 = text.trim().parse().map_err(|_| format!("{text:?} is not a number"))?;
    if hours > 24 { Err(format!("{hours} is more than a day")) } else { Ok(hours) }
}

/// 1. A table test: replace each "?" with the expected slug. The message names the failing input.
#[test]
fn slugs() {
    for (input, expected) in [("Big Launch", "big-launch"), ("  spaced   out ", "spaced-out"), ("ONE", "one")] {
        assert_eq!(slug(input), expected, "input {input:?}");
    }
}

/// 2. A test that returns Result can use `?`. Make this one pass by using `?` on parse_hours("8").
#[test]
fn eight_hours_parse() -> Result<(), String> {
    let hours = parse_hours("8")?;
    assert_eq!(hours, 8);
    Ok(())
}

/// 3. Check the failures without unwrap: assert on the Err values.
#[test]
fn bad_hours_are_errors() {
    assert_eq!(parse_hours("x"), Err("\"x\" is not a number".to_string()));
    assert!(parse_hours("25").is_err());
}

/// 4. Tests can be grouped in a module, like unit tests next to the code.
mod grouped {
    use super::*;

    #[test]
    fn zero_is_fine() {
        assert_eq!(parse_hours("0"), Ok(0));
    }
}
