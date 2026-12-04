//! One possible solution for tests/running_fix.rs.

use std::sync::atomic::{AtomicU64, Ordering};

static HITS: AtomicU64 = AtomicU64::new(0);

fn hit() {
    HITS.fetch_add(1, Ordering::Relaxed);
}

fn hits() -> u64 {
    HITS.load(Ordering::Relaxed)
}

#[test]
fn no_hit_is_lost() {
    std::thread::scope(|scope| {
        for _ in 0..4 {
            scope.spawn(|| (0..1000).for_each(|_| hit()));
        }
    });

    assert_eq!(hits(), 4000);
}
