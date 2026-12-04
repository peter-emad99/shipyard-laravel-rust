//! Macros, for reading.
//! Run: cargo test --test macros

/// 1. Build "Ship (3 open)" with named holes in `format!`.
fn label(name: &str, open: usize) -> String {
    todo!("format! with {{name}} and {{open}}: {name} {open}")
}

/// 2. Read the derive: which line in the test needs each trait?
#[derive(Debug, Clone, PartialEq)]
struct Tag {
    name: String,
}

/// 3. A macro that builds a Vec<Tag> from names: tags!["bug", "ui"].
macro_rules! tags {
    ($($name:expr),* $(,)?) => {
        { $(let _ = $name;)* todo!("repeat Tag {{ … }} for each name") }
    };
}

#[test]
fn format_checks_names() {
    assert_eq!(label("Ship", 3), "Ship (3 open)");
}

#[test]
fn derives_add_abilities() {
    let tag = Tag { name: "bug".into() };
    let copy = tag.clone();
    assert_eq!(tag, copy);
    assert_eq!(format!("{tag:?}"), "Tag { name: \"bug\" }");
}

#[test]
fn a_macro_repeats_its_pattern() {
    let made: Vec<Tag> = tags!["bug", "ui"];
    assert_eq!(made.len(), 2);
    assert_eq!(made[1].name, "ui");
}
