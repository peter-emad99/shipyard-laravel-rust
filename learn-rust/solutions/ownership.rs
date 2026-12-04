//! One possible solution for tests/ownership.rs.

#[derive(Debug, PartialEq)]
struct Task {
    title: String,
    done: bool,
}

/// 1. Only reads, so it borrows. Count the tasks that are done.
fn count_done(tasks: &[Task]) -> usize {
    tasks.iter().filter(|task| task.done).count()
}

/// 2. Changes the caller's task, so it borrows with `&mut`.
fn complete(task: &mut Task) {
    task.done = true;
}

/// 3. Consumes the list and returns only the titles. Don't clone anything: the tasks are yours.
fn into_titles(tasks: Vec<Task>) -> Vec<String> {
    tasks.into_iter().map(|task| task.title).collect()
}

/// 4. Take the first task out of the list, or None if there isn't one.
fn take_first(tasks: &mut Vec<Task>) -> Option<Task> {
    if tasks.is_empty() { None } else { Some(tasks.remove(0)) }
}

fn task(title: &str, done: bool) -> Task {
    Task { title: title.to_string(), done }
}

#[test]
fn counting_leaves_the_list_usable() {
    let tasks = vec![task("Plan", true), task("Build", false), task("Test", true)];

    assert_eq!(count_done(&tasks), 2);
    assert_eq!(tasks.len(), 3);
}

#[test]
fn completing_changes_the_original() {
    let mut build = task("Build", false);
    complete(&mut build);

    assert!(build.done);
}

#[test]
fn titles_move_out_of_the_tasks() {
    let tasks = vec![task("Plan", true), task("Build", false)];

    assert_eq!(into_titles(tasks), ["Plan", "Build"]);
}

#[test]
fn the_first_task_changes_owner() {
    let mut tasks = vec![task("Plan", true), task("Build", false)];

    assert_eq!(take_first(&mut tasks), Some(task("Plan", true)));
    assert_eq!(tasks, [task("Build", false)]);
    assert_eq!(take_first(&mut Vec::new()), None);
}
