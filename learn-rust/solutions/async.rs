//! One possible solution for tests/async.rs.

use std::sync::{Arc, Mutex};
use std::time::Duration;

use tokio::time::{Instant, sleep};

async fn slow_count(value: u64) -> Result<u64, String> {
    sleep(Duration::from_millis(100)).await;
    Ok(value)
}

/// 1. One after the other: 200 ms. Add the two counts.
async fn in_order() -> Result<u64, String> {
    let first = slow_count(1).await?;
    let second = slow_count(2).await?;

    Ok(first + second)
}

/// 2. Together: 100 ms. Use tokio::try_join!, which is what Laravel's task::try_join! is like.
async fn together() -> Result<u64, String> {
    let (first, second) = tokio::try_join!(slow_count(1), slow_count(2))?;

    Ok(first + second)
}

/// 3. Add one to a number other tasks are changing too.
fn add_one(hits: &Mutex<u64>) {
    *hits.lock().unwrap() += 1;
}

/// 4. Start ten tasks that each call add_one, wait for them all, and return the total. Each task
/// needs its own handle: clone the Arc, then `async move`.
async fn ten_hits() -> u64 {
    let hits = Arc::new(Mutex::new(0));
    let mut handles = Vec::new();

    for _ in 0..10 {
        let hits = Arc::clone(&hits);
        handles.push(tokio::spawn(async move { add_one(&hits) }));
    }

    for handle in handles {
        handle.await.unwrap();
    }

    *hits.lock().unwrap()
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
