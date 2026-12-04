//! One possible solution for tests/memory.rs.

/// 1. Return a new, owned String: the text in upper case with "!" at the end.
fn shout(text: &str) -> String {
    format!("{}!", text.to_uppercase())
}

/// 2. Add " (archived)" to the String you were lent. Nothing is returned: change it in place.
fn mark_archived(name: &mut String) {
    name.push_str(" (archived)");
}

/// 3. How many bytes, and how many characters? They differ: UTF-8 uses 1 to 4 bytes for each.
fn bytes_and_chars(text: &str) -> (usize, usize) {
    (text.len(), text.chars().count())
}

#[test]
fn shout_makes_new_text() {
    let name = String::from("ship it");

    assert_eq!(shout(&name), "SHIP IT!");
    assert_eq!(name, "ship it");
}

#[test]
fn mark_archived_changes_the_original() {
    let mut name = String::from("Website");
    mark_archived(&mut name);

    assert_eq!(name, "Website (archived)");
}

#[test]
fn bytes_are_not_characters() {
    assert_eq!(bytes_and_chars("done"), (4, 4));
    assert_eq!(bytes_and_chars("café"), (5, 4));
    assert_eq!(bytes_and_chars("مرحبا"), (10, 5));
}
