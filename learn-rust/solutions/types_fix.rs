//! One possible solution for tests/types_fix.rs.

#[derive(Clone, Copy)]
enum Role {
    Owner,
    Editor,
    Viewer,
    Guest,
}

fn can_edit(role: Role) -> bool {
    match role {
        Role::Owner | Role::Editor => true,
        Role::Viewer | Role::Guest => false,
    }
}

fn days_left(due_in: Option<i64>) -> String {
    match due_in {
        Some(days) => format!("{days} days left"),
        None => "No due date".to_string(),
    }
}

#[test]
fn guests_cannot_edit() {
    assert!(can_edit(Role::Owner));
    assert!(can_edit(Role::Editor));
    assert!(!can_edit(Role::Viewer));
    assert!(!can_edit(Role::Guest));
}

#[test]
fn a_missing_due_date_has_words() {
    assert_eq!(days_left(Some(3)), "3 days left");
    assert_eq!(days_left(None), "No due date");
}
