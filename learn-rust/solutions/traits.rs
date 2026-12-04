//! One possible solution for tests/traits.rs.

trait Notifier {
    fn channel(&self) -> &str;

    /// 1. A default method: "[email] Hello". It only uses what the trait promises.
    fn format(&self, message: &str) -> String {
        format!("[{}] {message}", self.channel())
    }
}

struct Email;
struct Sms {
    sender: String,
}

impl Notifier for Email {
    fn channel(&self) -> &str {
        "email"
    }
}

impl Notifier for Sms {
    fn channel(&self) -> &str {
        "sms"
    }

    /// 2. Replace the default: "[sms from Shipyard] Hello".
    fn format(&self, message: &str) -> String {
        format!("[sms from {}] {message}", self.sender)
    }
}

/// 3. One concrete type, chosen by the caller: a copy of this is compiled for each type used.
fn notify(notifier: &impl Notifier, message: &str) -> String {
    notifier.format(message)
}

/// 4. A list of different types. Each Box is a pointer, so they're all the same size.
fn notify_all(notifiers: &[Box<dyn Notifier>], message: &str) -> Vec<String> {
    notifiers.iter().map(|notifier| notifier.format(message)).collect()
}

/// 5. Works for any type that can be compared and copied. None for an empty list.
fn largest<T: PartialOrd + Copy>(items: &[T]) -> Option<T> {
    let mut largest = *items.first()?;

    for &item in items {
        if item > largest {
            largest = item;
        }
    }

    Some(largest)
}

fn sms() -> Sms {
    Sms { sender: "Shipyard".to_string() }
}

#[test]
fn a_default_method_comes_free() {
    assert_eq!(Email.format("Hello"), "[email] Hello");
}

#[test]
fn a_type_can_replace_the_default() {
    assert_eq!(notify(&sms(), "Hello"), "[sms from Shipyard] Hello");
}

#[test]
fn different_types_in_one_list() {
    let all: Vec<Box<dyn Notifier>> = vec![Box::new(Email), Box::new(sms())];

    assert_eq!(notify_all(&all, "Hi"), ["[email] Hi", "[sms from Shipyard] Hi"]);
}

#[test]
fn one_function_for_many_types() {
    assert_eq!(largest(&[3, 9, 4]), Some(9));
    assert_eq!(largest(&['b', 'a']), Some('b'));
    assert_eq!(largest::<f64>(&[]), None);
}
