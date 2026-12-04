//! A Guest role was added, and the compiler found a decision nobody made. Guests may not
//! edit. Fix it without a `_` arm. Then notice what would have happened with one.
//! Run: cargo test --test types_fix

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
        Role::Viewer => false,
    }
}

fn days_left(due_in: Option<i64>) -> String {
    // `due_in` may be missing. The test says what to show then.
    format!("{} days left", due_in + 0)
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
