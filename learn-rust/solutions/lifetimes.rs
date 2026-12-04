//! One possible solution for tests/lifetimes.rs.

/// 1. A view of the text before the first line break. No lifetime is written: with one borrowed
/// argument, the compiler knows where the result comes from.
fn first_line(text: &str) -> &str {
    text.lines().next().unwrap_or("")
}

/// 2. The longer one, or `a` when they're equal. The result may borrow from either.
fn longer<'a>(a: &'a str, b: &'a str) -> &'a str {
    if b.len() > a.len() { b } else { a }
}

/// 3. A struct that borrows its text can't outlive it.
struct Excerpt<'a> {
    text: &'a str,
}

impl<'a> Excerpt<'a> {
    /// The first `max` characters of the text, still borrowed from it. Careful: cutting at a byte
    /// position inside a character panics.
    fn cut(&self, max: usize) -> &'a str {
        match self.text.char_indices().nth(max) {
            Some((end, _)) => &self.text[..end],
            None => self.text,
        }
    }
}

#[test]
fn the_first_line_is_a_view() {
    let body = String::from("Summary\nDetails");
    let line = first_line(&body);

    assert_eq!(line, "Summary");
    assert_eq!(line.as_ptr(), body.as_ptr(), "same memory, nothing copied");
    assert_eq!(first_line(""), "");
}

#[test]
fn longer_can_return_either() {
    assert_eq!(longer("plan", "build"), "build");
    assert_eq!(longer("review", "build"), "review");
    assert_eq!(longer("plan", "test"), "plan");
}

#[test]
fn excerpts_cut_between_characters() {
    let body = String::from("café au lait");
    let cut = Excerpt { text: &body }.cut(4);

    assert_eq!(cut, "café"); // the Excerpt is gone, but body isn't
    assert_eq!(Excerpt { text: "short" }.cut(20), "short");
}
