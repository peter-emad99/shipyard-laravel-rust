//! How a program runs: a counter that every thread shares. Make it compile, and lose no hit.
//! Run: cargo test --test running_fix

static HITS: u64 = 0;

fn hit() {
    HITS += 1;
}

fn hits() -> u64 {
    HITS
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
