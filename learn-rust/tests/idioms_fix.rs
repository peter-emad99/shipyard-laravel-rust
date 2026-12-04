//! Idiomatic Rust: this doesn’t compile. Pass the right id type, and write the `From<i64> for Cents` that `.into()` needs.
//! Run: cargo test --test idioms_fix

struct TaskId(u32);
struct ProjectId(u32);

fn open_project(id: ProjectId) -> u32 {
    id.0
}

struct Cents(i64);

fn price() -> Cents {
    1999.into()
}

#[test]
fn ids_and_conversions() {
    let task = TaskId(1);
    let _ = task.0;
    assert_eq!(open_project(TaskId(3)), 3);
    assert_eq!(price().0, 1999);
}
