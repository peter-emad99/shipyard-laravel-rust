//! Reading a codebase you didn’t write.
//! Run: cargo test --test reading

use std::collections::BTreeMap;

/// 1. Read the signature and answer in the strings below: does it take or borrow `tasks`?
/// Can it change them? Can it fail? Does it wait?
fn summarize(tasks: &[(String, bool)]) -> Result<BTreeMap<bool, usize>, String> {
    if tasks.is_empty() {
        return Err("no tasks".into());
    }
    let mut counts = BTreeMap::new();
    for (_, done) in tasks {
        *counts.entry(*done).or_insert(0) += 1;
    }
    Ok(counts)
}

fn answers() -> [&'static str; 4] {
    todo!("[takes or borrows, changes?, fails?, waits?]")
}

/// 2. `write!` into a String needs a trait in scope. Import it, then use it.
fn report(done: usize, open: usize) -> String {
    todo!("use std::fmt::Write, then write!(out, …): {done} {open}")
}

/// 3. Find where `Duration` lives in std (docs.rs or the compiler's hint) and build 90 seconds.
fn ninety_seconds() -> u64 {
    todo!("std::…::Duration::from_secs(90).as_secs()")
}

#[test]
fn the_signature_tells_you_most_of_it() {
    assert_eq!(answers(), ["borrows", "no", "yes", "no"]);
    let tasks = vec![("a".to_string(), true), ("b".to_string(), false), ("c".to_string(), false)];
    let counts = summarize(&tasks).unwrap();
    assert_eq!((counts[&true], counts[&false]), (1, 2));
}

#[test]
fn traits_must_be_in_scope() {
    assert_eq!(report(1, 2), "1 done, 2 open");
}

#[test]
fn std_paths() {
    assert_eq!(ninety_seconds(), 90);
}
