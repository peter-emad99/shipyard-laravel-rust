//! Iterators and closures.
//! Run: cargo test --test iterators

use std::collections::HashMap;

#[derive(Debug, Clone, PartialEq)]
struct Task {
    id: u32,
    title: String,
    done: bool,
}

fn tasks() -> Vec<Task> {
    vec![
        Task { id: 1, title: "Docs".into(), done: true },
        Task { id: 2, title: "Ship".into(), done: false },
        Task { id: 3, title: "Test".into(), done: false },
        Task { id: 4, title: "Demo".into(), done: false },
    ]
}

/// 1. The titles of the first `limit` open tasks. Lend the tasks: return `&str`s.
fn open_titles(tasks: &[Task], limit: usize) -> Vec<&str> {
    todo!("filter, map, take, collect: {} {limit}", tasks.len())
}

/// 2. Look tasks up by id.
fn by_id(tasks: &[Task]) -> HashMap<u32, &Task> {
    todo!("collect pairs into a HashMap: {}", tasks.len())
}

/// 3. Parse every line, or return the first error.
fn parse_all(lines: &[&str]) -> Result<Vec<u32>, std::num::ParseIntError> {
    todo!("collect into Result<Vec<_>, _>: {lines:?}")
}

/// 4. Call `check` on each task and count how many times it was called (an FnMut closure).
fn count_checks(tasks: &[Task]) -> (usize, usize) {
    let mut calls = 0;
    let done = { todo!("filter with a closure that changes calls: {} {calls}", tasks.len()) };
    (done, calls)
}

#[test]
fn a_chain_lends_and_stops_early() {
    let tasks = tasks();
    assert_eq!(open_titles(&tasks, 2), ["Ship", "Test"]);
    assert_eq!(tasks.len(), 4);
}

#[test]
fn collect_builds_what_you_ask_for() {
    let tasks = tasks();
    assert_eq!(by_id(&tasks)[&3].title, "Test");
    assert_eq!(parse_all(&["1", " 2 "]), Ok(vec![1, 2]));
    assert!(parse_all(&["1", "x"]).is_err());
}

#[test]
fn closures_can_change_what_they_capture() {
    assert_eq!(count_checks(&tasks()), (1, 4));
}
