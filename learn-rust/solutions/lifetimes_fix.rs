//! One possible solution for tests/lifetimes_fix.rs.

fn slug(title: &str) -> String {
    title.to_lowercase().replace(' ', "-")
}

fn title_or<'a>(title: &'a str, fallback: &'a str) -> &'a str {
    if title.is_empty() { fallback } else { title }
}

#[test]
fn slugs_are_new_text() {
    assert_eq!(slug("Ship It"), "ship-it");
}

#[test]
fn the_title_or_the_fallback() {
    assert_eq!(title_or("Plan", "Untitled"), "Plan");
    assert_eq!(title_or("", "Untitled"), "Untitled");
}
