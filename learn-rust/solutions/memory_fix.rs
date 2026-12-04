//! One possible solution for tests/memory_fix.rs.

struct Tag {
    name: String,
    color: String,
}

fn bug_tag() -> Tag {
    Tag { name: "bug".to_string(), color: "red".to_string() }
}

#[test]
fn the_tag_owns_its_text() {
    let mut tag = bug_tag();
    tag.name.push_str("fix");

    assert_eq!(tag.name, "bugfix");
    assert_eq!(tag.color, "red");
}
