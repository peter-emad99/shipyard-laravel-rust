//! This doesn't compile. Read the error, then fix it without changing the test.
//! Run: cargo test --test memory_fix

struct Tag {
    name: String,
    color: String,
}

fn bug_tag() -> Tag {
    Tag { name: "bug", color: "red" }
}

#[test]
fn the_tag_owns_its_text() {
    let mut tag = bug_tag();
    tag.name.push_str("fix");

    assert_eq!(tag.name, "bugfix");
    assert_eq!(tag.color, "red");
}
