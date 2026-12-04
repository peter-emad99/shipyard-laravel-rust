//! Syntax: three small mistakes from other languages. Fix them without changing the test.
//! Run: cargo test --test syntax_fix

fn double(number: i32) -> i32 {
    number * 2;
}

fn sum(numbers: &[i32]) -> i32 {
    let total = 0;
    for number in numbers {
        total += number;
    }
    total
}

fn describe(numbers: &[i32]) -> &'static str {
    if numbers { "some" } else { "none" }
}

#[test]
fn it_reads_like_rust() {
    assert_eq!(double(21), 42);
    assert_eq!(sum(&[1, 2, 3]), 6);
    assert_eq!(describe(&[]), "none");
    assert_eq!(describe(&[1]), "some");
}
