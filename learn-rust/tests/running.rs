//! How a program runs.
//! Run: cargo test --test running

use std::cell::RefCell;

/// 1. `plan` does nothing yet. Run it and return the results.
fn run_plan(plan: impl Iterator<Item = u32>) -> Vec<u32> {
    todo!("something has to consume it; size hint: {:?}", plan.size_hint())
}

/// 2. The first number above 10. Stop there: the rest must not be looked at.
fn first_big(mut plan: impl Iterator<Item = u32>) -> Option<u32> {
    todo!("not collect; size hint: {:?}", plan.by_ref().size_hint())
}

/// Writes its name in the log when it's dropped.
struct Noisy<'a> {
    name: &'static str,
    log: &'a RefCell<Vec<&'static str>>,
}

impl Drop for Noisy<'_> {
    fn drop(&mut self) {
        self.log.borrow_mut().push(self.name);
    }
}

/// 3. Don't change this function. Write the order its values are dropped in, in `drop_order`.
fn drops(log: &RefCell<Vec<&'static str>>) {
    let _a = Noisy { name: "a", log };
    let b = Noisy { name: "b", log };
    {
        let _c = Noisy { name: "c", log };
    }
    drop(b);
    let _d = Noisy { name: "d", log };
}

fn drop_order() -> [&'static str; 4] {
    todo!("variables in one block are dropped in reverse order")
}

/// 4. Call `work`, and return its result. Calling alone isn't enough.
async fn work() -> u32 {
    42
}

async fn run_future() -> u32 {
    todo!("run work()")
}

#[test]
fn a_plan_runs_when_consumed() {
    assert_eq!(run_plan([1, 2].into_iter().map(|n| n * 2)), [2, 4]);
}

#[test]
fn a_lazy_plan_stops_early() {
    let looked_at = RefCell::new(0);
    let numbers = [5, 20, 30].into_iter().inspect(|_| *looked_at.borrow_mut() += 1);

    assert_eq!(first_big(numbers), Some(20));
    assert_eq!(*looked_at.borrow(), 2);
}

#[test]
fn drops_have_a_known_order() {
    let log = RefCell::new(Vec::new());
    drops(&log);

    assert_eq!(*log.borrow(), drop_order());
}

#[tokio::test]
async fn a_future_runs_when_awaited() {
    assert_eq!(run_future().await, 42);
}
