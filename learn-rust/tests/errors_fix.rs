//! Lesson 5: `?` needs a function that can return an error. Fix both without `.unwrap()`.
//! Run: cargo test --test errors_fix

fn double(text: &str) -> i64 {
    text.parse::<i64>()? * 2
}

/// `?` works on Option too, but not mixed with Result.
fn first_word_length(text: &str) -> Result<usize, String> {
    let word = text.split_whitespace().next()?;

    Ok(word.len())
}

#[test]
fn doubling_can_fail() {
    assert_eq!(double("21"), Ok(42));
    assert!(double("x").is_err());
}

#[test]
fn no_words_is_an_error_with_a_reason() {
    assert_eq!(first_word_length("ship it"), Ok(4));
    assert_eq!(first_word_length("  "), Err("no words".to_string()));
}
