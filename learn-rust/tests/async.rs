//! Async and shared state.
//! Run: cargo test --test async

use std::sync::{Arc, Mutex};
use std::time::Duration;

use tokio::time::{Instant, sleep};

async fn slow_count(value: u64) -> Result<u64, String> {
    sleep(Duration::from_millis(100)).await;
    Ok(value)
}

/// 1. One after the other: 200 ms. Add the two counts.
async fn in_order() -> Result<u64, String> {
    todo!("await slow_count(1), then slow_count(2)")
}

/// 2. Together: 100 ms. Use tokio::try_join!, which is what Laravel's task::try_join! is like.
async fn together() -> Result<u64, String> {
    todo!("let (a, b) = tokio::try_join!(…)?")
}

/// 3. Add one to a number other tasks are changing too.
fn add_one(hits: &Mutex<u64>) {
    todo!("lock() waits for your turn; `*` reaches the number: {hits:?}")
}

/// 4. Start ten tasks that each call add_one, wait for them all, and return the total. Each task
/// needs its own handle: clone the Arc, then `async move`.
async fn ten_hits() -> u64 {
    let hits = Arc::new(Mutex::new(0));
    todo!("tokio::spawn ten times, then await each handle: {hits:?}")
}

#[tokio::test(start_paused = true)]
async fn waiting_in_order_adds_up() {
    let started = Instant::now();

    assert_eq!(in_order().await, Ok(3));
    assert_eq!(started.elapsed().as_millis() / 100, 2);
}

#[tokio::test(start_paused = true)]
async fn waiting_together_does_not() {
    let started = Instant::now();

    assert_eq!(together().await, Ok(3));
    assert_eq!(started.elapsed().as_millis() / 100, 1);
}

#[test]
fn one_at_a_time() {
    let hits = Mutex::new(41);
    add_one(&hits);

    assert_eq!(*hits.lock().unwrap(), 42);
}

#[tokio::test]
async fn no_hit_is_lost() {
    assert_eq!(ten_hits().await, 10);
}
