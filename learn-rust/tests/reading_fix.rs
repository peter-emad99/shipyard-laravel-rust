//! Reading a codebase you didn’t write: this doesn’t compile. Bring `Instant` and the `Write` trait into scope.
//! Run: cargo test --test reading_fix

fn elapsed_label() -> String {
    let started = Instant::now();
    let mut out = String::new();
    write!(out, "{}", started.elapsed().as_secs()).unwrap();
    out
}

#[test]
fn it_reports_zero_seconds() {
    assert_eq!(elapsed_label(), "0");
}
