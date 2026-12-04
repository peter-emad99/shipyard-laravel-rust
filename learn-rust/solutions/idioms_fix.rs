//! One possible solution for tests/idioms_fix.rs.

struct TaskId(u32);
struct ProjectId(u32);

fn open_project(id: ProjectId) -> u32 {
    id.0
}

struct Cents(i64);

impl From<i64> for Cents {
    fn from(value: i64) -> Self {
        Cents(value)
    }
}

fn price() -> Cents {
    1999.into()
}

#[test]
fn ids_and_conversions() {
    let task = TaskId(1);
    let _ = task.0;
    assert_eq!(open_project(ProjectId(3)), 3);
    assert_eq!(price().0, 1999);
}
