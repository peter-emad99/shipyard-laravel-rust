//! One possible solution for tests/iterators.rs.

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
    tasks.iter().filter(|t| !t.done).map(|t| t.title.as_str()).take(limit).collect()
}

/// 2. Look tasks up by id.
fn by_id(tasks: &[Task]) -> HashMap<u32, &Task> {
    tasks.iter().map(|t| (t.id, t)).collect()
}

/// 3. Parse every line, or return the first error.
fn parse_all(lines: &[&str]) -> Result<Vec<u32>, std::num::ParseIntError> {
    lines.iter().map(|line| line.trim().parse::<u32>()).collect()
}

/// 4. Call `check` on each task and count how many times it was called (an FnMut closure).
fn count_checks(tasks: &[Task]) -> (usize, usize) {
    let mut calls = 0;
    let done = tasks
        .iter()
        .filter(|t| {
            calls += 1;
            t.done
        })
        .count();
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
