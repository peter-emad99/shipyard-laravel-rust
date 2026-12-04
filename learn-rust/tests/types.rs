//! Types as design.
//! Run: cargo test --test types

/// The state and the data that belongs to it travel together.
#[derive(Clone, Debug, PartialEq)]
enum Export {
    Waiting,
    Writing { percent: u8 },
    Done { path: String },
    Failed { reason: String },
}

impl Export {
    /// 1. "Waiting", "Writing 40%", "Ready: a.csv" or "Failed: disk full". No `_` arm.
    fn label(&self) -> String {
        todo!("match every case of {self:?}")
    }

    /// 2. The path, only when there is one.
    fn path(&self) -> Option<&str> {
        todo!("match one case of {self:?}; everything else is None")
    }
}

/// 3. A percentage that's always between 0 and 100. The field is private to its module, so
/// `Percent::new` is the only way to make one: nobody has to check it again.
mod percent {
    #[derive(Clone, Copy, Debug, PartialEq)]
    pub struct Percent(u8);

    impl Percent {
        pub fn new(value: u8) -> Option<Self> {
            todo!("None when {value} is above 100")
        }

        pub fn get(self) -> u8 {
            self.0
        }
    }
}

use percent::Percent;

/// 4. Two ids that can't be confused. Return true when the user is the task's assignee.
#[derive(Clone, Copy, Debug, PartialEq)]
struct UserId(i64);

fn is_assignee(assignee: Option<UserId>, user: UserId) -> bool {
    todo!("compare {assignee:?} with {user:?}; there may be no assignee")
}

#[test]
fn every_state_has_a_label() {
    assert_eq!(Export::Waiting.label(), "Waiting");
    assert_eq!(Export::Writing { percent: 40 }.label(), "Writing 40%");
    assert_eq!(Export::Done { path: "a.csv".into() }.label(), "Ready: a.csv");
    assert_eq!(Export::Failed { reason: "disk full".into() }.label(), "Failed: disk full");
}

#[test]
fn only_a_finished_export_has_a_path() {
    assert_eq!(Export::Done { path: "a.csv".into() }.path(), Some("a.csv"));
    assert_eq!(Export::Writing { percent: 99 }.path(), None);
}

#[test]
fn a_percent_is_never_above_100() {
    assert_eq!(Percent::new(100).map(Percent::get), Some(100));
    assert_eq!(Percent::new(101), None);
}

#[test]
fn nobody_is_not_the_assignee() {
    assert!(is_assignee(Some(UserId(1)), UserId(1)));
    assert!(!is_assignee(Some(UserId(2)), UserId(1)));
    assert!(!is_assignee(None, UserId(1)));
}
