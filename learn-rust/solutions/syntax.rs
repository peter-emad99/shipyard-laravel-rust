//! One possible solution for tests/syntax.rs.

/// 1. "late" below 0, "today" at 0, otherwise "in 3 days". One `if` expression, no `return`.
fn due(days: i64) -> String {
    if days < 0 {
        "late".to_string()
    } else if days == 0 {
        "today".to_string()
    } else {
        format!("in {days} days")
    }
}

/// 2. 0 is "none", 1 to 3 is "few", an even number above is "many", any other is "odd many".
fn amount(count: u32) -> &'static str {
    match count {
        0 => "none",
        1..=3 => "few",
        n if n % 2 == 0 => "many",
        _ => "odd many",
    }
}

/// 3. Join the titles, numbered from 1: "1. Plan\n2. Build\n". Use a `for` loop and `enumerate`.
fn numbered(titles: &[&str]) -> String {
    let mut text = String::new();

    for (index, title) in titles.iter().enumerate() {
        text.push_str(&format!("{}. {title}\n", index + 1));
    }

    text
}

/// 4. Fill in the three functions. Which one needs `&`, which one `&mut`, which one no self?
struct Counter {
    total: u32,
}

impl Counter {
    fn new() -> Self {
        Self { total: 0 }
    }

    fn add(&mut self, amount: u32) {
        self.total += amount;
    }

    fn is_empty(&self) -> bool {
        self.total == 0
    }
}

#[test]
fn if_gives_a_value() {
    assert_eq!([due(-1), due(0), due(3)], ["late", "today", "in 3 days"]);
}

#[test]
fn match_takes_the_first_that_fits() {
    assert_eq!([amount(0), amount(3), amount(4), amount(5)], ["none", "few", "many", "odd many"]);
}

#[test]
fn loops_can_count() {
    assert_eq!(numbered(&["Plan", "Build"]), "1. Plan\n2. Build\n");
    assert_eq!(numbered(&[]), "");
}

#[test]
fn methods_look_or_change() {
    let mut counter = Counter::new();
    assert!(counter.is_empty());

    counter.add(2);
    counter.add(3);

    assert_eq!(counter.total, 5);
    assert!(!counter.is_empty());
}
