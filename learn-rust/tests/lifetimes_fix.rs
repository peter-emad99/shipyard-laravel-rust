//! Both functions return a loan the compiler can't accept. Fix their signatures or
//! bodies. Returning owned text is right for one of them; a lifetime is right for the other.
//! Run: cargo test --test lifetimes_fix

fn slug(title: &str) -> &str {
    let slug = title.to_lowercase().replace(' ', "-");
    &slug
}

fn title_or(title: &str, fallback: &str) -> &str {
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
