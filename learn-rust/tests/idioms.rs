//! Idiomatic Rust.
//! Run: cargo test --test idioms

/// 1. Two ids that can't be mixed up.
#[derive(Debug, Clone, Copy, PartialEq)]
struct TaskId(u32);
#[derive(Debug, Clone, Copy, PartialEq)]
struct UserId(u32);

fn assign(task: TaskId, user: UserId) -> String {
    todo!("{task:?} {user:?}")
}

/// 2. Checked once: trimmed, lower case, contains '@'.
#[derive(Debug, PartialEq)]
struct Email(String);

impl TryFrom<&str> for Email {
    type Error = String;

    fn try_from(text: &str) -> Result<Self, Self::Error> {
        todo!("{text}")
    }
}

/// 3. Each state carries only the data it has.
#[derive(Debug, PartialEq)]
enum Export {
    Queued,
    Writing { percent: u8 },
    Done { url: String },
}

fn describe(export: &Export) -> String {
    todo!("match every state: {export:?}")
}

#[test]
fn ids_go_in_the_right_order() {
    assert_eq!(assign(TaskId(4), UserId(7)), "task 4 → user 7");
}

#[test]
fn an_email_is_checked_once() {
    assert_eq!(Email::try_from(" Ada@Example.com "), Ok(Email("ada@example.com".into())));
    assert!(Email::try_from("ada").is_err());
}

#[test]
fn states_carry_their_data() {
    assert_eq!(describe(&Export::Queued), "waiting");
    assert_eq!(describe(&Export::Writing { percent: 40 }), "40%");
    assert_eq!(describe(&Export::Done { url: "/e/1".into() }), "ready at /e/1");
}
