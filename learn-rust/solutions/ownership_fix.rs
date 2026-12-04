//! One possible solution for tests/ownership_fix.rs.

struct Task {
    title: String,
    done: bool,
}

fn describe(task: &Task) -> String {
    format!("{} (done: {})", task.title, task.done)
}

fn add_summary(lines: &mut Vec<String>) {
    let first = &lines[0];
    let summary = format!("First: {first}");
    lines.push("---".to_string());
    lines.push(summary);
}

#[test]
fn describing_a_task_does_not_consume_it() {
    let task = Task { title: "Plan".to_string(), done: true };

    let line = describe(&task);

    assert_eq!(line, "Plan (done: true)");
    assert_eq!(task.title, "Plan");
}

#[test]
fn the_summary_names_the_first_line() {
    let mut lines = vec!["Plan".to_string()];
    add_summary(&mut lines);

    assert_eq!(lines, ["Plan", "---", "First: Plan"]);
}
