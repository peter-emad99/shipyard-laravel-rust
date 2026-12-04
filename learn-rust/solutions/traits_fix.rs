//! One possible solution for tests/traits_fix.rs.

use std::fmt::Display;

#[derive(Debug, PartialEq)]
struct Priority(u8);

fn join<T: Display>(items: &[T]) -> String {
    items.iter().map(|item| item.to_string()).collect::<Vec<_>>().join(", ")
}

/// Two different types behind one trait.
fn label(number: bool) -> Box<dyn Display> {
    if number { Box::new(7) } else { Box::new("seven") }
}

#[test]
fn priorities_can_be_compared() {
    assert_eq!(Priority(1), Priority(1));
}

#[test]
fn anything_displayable_can_be_joined() {
    assert_eq!(join(&[1, 2]), "1, 2");
    assert_eq!(join(&["a", "b"]), "a, b");
}

#[test]
fn one_of_two_types() {
    assert_eq!(label(true).to_string(), "7");
    assert_eq!(label(false).to_string(), "seven");
}
