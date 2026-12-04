//! One possible solution for tests/errors.rs.

use std::num::ParseIntError;

#[derive(Debug, PartialEq)]
enum TaskError {
    Empty,
    BadNumber(ParseIntError),
    TooBig(i64),
}

/// 1. What `?` calls when it meets a ParseIntError in a function that returns TaskError.
impl From<ParseIntError> for TaskError {
    fn from(error: ParseIntError) -> Self {
        Self::BadNumber(error)
    }
}

/// 2. "" is Empty, "abc" is BadNumber (use `?`), and more than 100 is TooBig.
fn parse_hours(text: &str) -> Result<i64, TaskError> {
    let text = text.trim();

    if text.is_empty() {
        return Err(TaskError::Empty);
    }

    let hours = text.parse::<i64>()?;

    if hours > 100 {
        return Err(TaskError::TooBig(hours));
    }

    Ok(hours)
}

/// 3. Add them up, stopping at the first bad one.
fn total_hours(lines: &[&str]) -> Result<i64, TaskError> {
    lines.iter().map(|line| parse_hours(line)).sum()
}

/// 4. Here a bad line is expected: skip it on purpose. Keep the good ones.
fn valid_hours(lines: &[&str]) -> Vec<i64> {
    lines.iter().filter_map(|line| parse_hours(line).ok()).collect()
}

#[test]
fn each_failure_is_a_different_value() {
    assert_eq!(parse_hours(" 8 "), Ok(8));
    assert_eq!(parse_hours(""), Err(TaskError::Empty));
    assert_eq!(parse_hours("101"), Err(TaskError::TooBig(101)));
    assert!(matches!(parse_hours("abc"), Err(TaskError::BadNumber(_))));
}

#[test]
fn a_total_stops_at_the_first_problem() {
    assert_eq!(total_hours(&["1", "2", "3"]), Ok(6));
    assert_eq!(total_hours(&["1", "", "abc"]), Err(TaskError::Empty));
}

#[test]
fn skipping_is_a_decision() {
    assert_eq!(valid_hours(&["1", "abc", "3"]), [1, 3]);
}
