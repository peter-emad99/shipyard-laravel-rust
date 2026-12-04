//! Iterators and closures: this doesn’t compile. Tell `collect` what to build, and lend the titles instead of using them up.
//! Run: cargo test --test iterators_fix

fn main_ids() -> Vec<u32> {
    let ids = vec![3, 1, 2].into_iter().map(|id| id * 10).collect();
    ids
}

fn titles_and_count() -> (Vec<String>, usize) {
    let titles = vec![String::from("a"), String::from("b")];
    let upper: Vec<String> = titles.into_iter().map(|t| t.to_uppercase()).collect();
    (upper, titles.len())
}

#[test]
fn ids_are_scaled() {
    assert_eq!(main_ids(), [30, 10, 20]);
}

#[test]
fn titles_are_kept() {
    assert_eq!(titles_and_count(), (vec!["A".to_string(), "B".to_string()], 2));
}
