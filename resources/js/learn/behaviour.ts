import type { outline } from './outline';

/** How the languages you know behave, next to this one. */
export interface Comparison {
    topic: string;
    php: string;
    js: string;
    rust: string;
}

/** Decide what happens before you run it. Every answer here was checked by running the code. */
export interface Prediction {
    question: string;
    code: string;
    options: string[];
    answer: number;
    why: string;
}

export const behaviour: Record<keyof typeof outline, { compare: Comparison[]; predict: Prediction[] }> = {
    syntax: {
        compare: [
            {
                topic: 'Declare',
                php: '`$name = "Plan";`',
                js: '`const` / `let`',
                rust: '`let` is closer to `const`; `let mut` is like `let`',
            },
            {
                topic: 'Return',
                php: '`return $x;`',
                js: '`return x`, or an arrow’s value',
                rust: 'the last line without `;`. `return` is for leaving early',
            },
            {
                topic: '`if` and `match`',
                php: '`match` gives a value, `if` doesn’t',
                js: '`if` doesn’t; `a ? b : c` does',
                rust: 'both give a value: `let x = if a { 1 } else { 2 };`',
            },
            {
                topic: 'Is it true?',
                php: '`if ($list)`: an empty one is false',
                js: '`if (list)`: an empty one is true',
                rust: 'only `bool`. Write `!list.is_empty()`',
            },
            {
                topic: 'Object',
                php: '`new Task(title: "Plan")`',
                js: '`{ title: "Plan" }`',
                rust: '`Task { title: "Plan".to_string() }`',
            },
            {
                topic: 'Static or not',
                php: '`Task::find()`, `$task->save()`',
                js: '`Task.find()`, `task.save()`',
                rust: '`Task::find()` on the type, `task.save()` on a value',
            },
            {
                topic: 'Types',
                php: 'optional, checked while running',
                js: 'TypeScript: checked, then erased',
                rust: 'always there, mostly guessed for you, checked before it runs',
            },
        ],
        predict: [
            {
                question: 'What does it print?',
                code: `let x = {
    let a = 2;
    a * 10
};
println!("{x}");`,
                options: ['20', '2', 'It doesn’t compile'],
                answer: 0,
                why: 'A block is an expression. Its last line has no `;`, so it’s the block’s value.',
            },
            {
                question: 'One character was added. What does it print?',
                code: `fn ten(a: i32) -> i32 {
    a * 10;
}
println!("{}", ten(2));`,
                options: ['20', '0', 'It doesn’t compile'],
                answer: 2,
                why: 'The `;` throws the value away, so the function returns `()` (“nothing”). It promised an `i32`. The compiler even suggests removing the semicolon.',
            },
            {
                question: 'What does it print?',
                code: `let list: Vec<i32> = Vec::new();
if list {
    println!("has items");
} else {
    println!("empty");
}`,
                options: ['has items', 'empty', 'It doesn’t compile'],
                answer: 2,
                why: 'Nothing is “truthy”. A condition must be a `bool`: `if list.is_empty()`.',
            },
            {
                question: 'What does it print?',
                code: `let x = 5;
let x = x + 1;
{
    let x = 100;
    let _ = x;
}
println!("{x}");`,
                options: ['6', '100', 'It doesn’t compile'],
                answer: 0,
                why: 'The second `let` makes a new variable with the same name (shadowing). The inner one exists only inside its block.',
            },
        ],
    },
    running: {
        compare: [
            {
                topic: 'What you deploy',
                php: 'source files, read by PHP',
                js: 'source files, read by Node',
                rust: 'one binary. No Rust needed on the server',
            },
            {
                topic: 'A process lives',
                php: 'one request of memory, then it’s forgotten',
                js: 'until you stop it',
                rust: 'until you stop it',
            },
            {
                topic: 'Requests at once',
                php: 'one per worker; more workers for more',
                js: 'many, on one thread, taking turns',
                rust: 'many, on one thread per CPU core',
            },
            {
                topic: 'Who switches tasks',
                php: 'the operating system, between workers',
                js: 'the event loop, at `await` and callbacks',
                rust: 'a library (Tokio), at `.await`',
            },
            {
                topic: 'CPU-heavy code',
                php: 'blocks its own request',
                js: 'blocks everyone',
                rust: 'blocks one thread: its share of the requests',
            },
            {
                topic: 'Memory is freed',
                php: 'by counting, and all of it after the request',
                js: 'by a garbage collector, sometime',
                rust: 'at a known `}`, decided while compiling',
            },
            {
                topic: 'Types while running',
                php: 'values carry their type',
                js: 'values carry their type',
                rust: 'gone. The machine code already knows',
            },
            {
                topic: 'A crash',
                php: 'ends that request',
                js: 'an uncaught error can end the process',
                rust: 'a panic ends that request or task; the others go on',
            },
        ],
        predict: [
            {
                question: 'In which order?',
                code: `struct Named(&'static str);

impl Drop for Named {
    fn drop(&mut self) {
        println!("drop {}", self.0);
    }
}

fn main() {
    let _a = Named("a");
    {
        let _b = Named("b");
        println!("inside");
    }
    println!("end");
}`,
                options: ['inside, drop b, end, drop a', 'inside, end, drop a, drop b', 'inside, end (freed later)'],
                answer: 0,
                why: 'No garbage collector: each value is freed exactly at the `}` of the block that owns it. You can point at the line.',
            },
            {
                question: 'What does it print?',
                code: `let names = vec!["plan", "build"];
let upper = names.iter().map(|name| {
    println!("working");
    name.to_uppercase()
});
println!("done");
let _ = upper;`,
                options: ['working, working, done', 'done', 'done, working, working'],
                answer: 1,
                why: 'In JavaScript `map` runs at once. Here an iterator is a plan, and nobody ran it. `collect()`, `for` or `count()` would.',
            },
            {
                question: 'What happens to the program?',
                code: `fn main() {
    let worker = std::thread::spawn(|| {
        panic!("bug");
    });
    let failed = worker.join().is_err();
    println!("failed: {failed}, still running");
}`,
                options: ['The whole program stops', 'failed: true, still running', 'It doesn’t compile'],
                answer: 1,
                why: 'A panic unwinds its own thread, and `join` hands it over as an `Err`. In the web app the framework does this for each request and answers 500.',
            },
        ],
    },
    memory: {
        compare: [
            {
                topic: '`b = a` with text',
                php: 'acts like a copy',
                js: 'shared, but text can’t change',
                rust: 'moves: `a` is closed',
            },
            {
                topic: '`b = a` with a list',
                php: 'acts like a copy',
                js: 'both see the same list',
                rust: 'moves: `a` is closed',
            },
            {
                topic: '`b = a` with an object',
                php: 'both see the same object',
                js: 'both see the same object',
                rust: 'moves, unless the type is `Copy`',
            },
            { topic: 'A real copy', php: '`clone $a`', js: '`structuredClone(a)`', rust: '`a.clone()`' },
            {
                topic: 'Length of “café”',
                php: '`strlen` 5, `mb_strlen` 4',
                js: '`length` 4',
                rust: '`len()` 5 bytes, `chars().count()` 4',
            },
        ],
        predict: [
            {
                question: 'What does it print?',
                code: `let text = "café";
println!("{} {}", text.len(), text.chars().count());`,
                options: ['4 4', '5 4', '5 5'],
                answer: 1,
                why: '`len()` counts bytes, and é takes two in UTF-8.',
            },
            {
                question: 'What does it print?',
                code: `let a = 5;
let mut b = a;
b += 1;
println!("{a} {b}");`,
                options: ['6 6', '5 6', 'It doesn’t compile'],
                answer: 1,
                why: 'Numbers are `Copy`: `b` is its own box. `a` is still usable.',
            },
            {
                question: 'The same with text. What does it print?',
                code: `let a = String::from("Plan");
let mut b = a;
b.push_str(" B");
println!("{a} {b}");`,
                options: ['Plan Plan B', 'Plan B Plan B', 'It doesn’t compile'],
                answer: 2,
                why: 'PHP gives the first answer. Rust moved the text into `b` and closed `a`: “borrow of moved value”. The next lesson is about this.',
            },
        ],
    },
    ownership: {
        compare: [
            {
                topic: 'Pass an object',
                php: 'shared; the function may change it',
                js: 'shared; the function may change it',
                rust: '`task` gives it, `&task` lends it, `&mut task` lends it to change',
            },
            {
                topic: 'Does this call change it?',
                php: 'read the function',
                js: 'read the function',
                rust: 'look for `&mut` at the call',
            },
            {
                topic: 'Change a list while looping',
                php: 'loops over a copy',
                js: 'allowed, and surprising',
                rust: 'doesn’t compile',
            },
            {
                topic: '`const`',
                php: 'the value can’t change',
                js: 'the name can’t change; the object can',
                rust: '`let` without `mut`: neither can change',
            },
        ],
        predict: [
            {
                question: 'What does it print?',
                code: `fn add(list: &mut Vec<i32>) {
    list.push(3);
}

let mut list = vec![1, 2];
add(&mut list);
println!("{}", list.len());`,
                options: ['2', '3', 'It doesn’t compile'],
                answer: 1,
                why: '`&mut` lends the real list, not a copy. Both the function and the call say so.',
            },
            {
                question: 'What does it print?',
                code: `let mut list = vec![1, 2, 3];
for n in &list {
    if *n == 2 {
        list.push(4);
    }
}
println!("{}", list.len());`,
                options: ['4', 'It loops for ever', 'It doesn’t compile'],
                answer: 2,
                why: 'The loop is reading the list (`&list`) while `push` wants to write. Many readers or one writer. Collect the changes first, then apply them after the loop.',
            },
            {
                question: 'What does it print?',
                code: `let list = vec![1, 2, 3];
let total: i32 = list.iter().sum();
let doubled: Vec<i32> = list.into_iter().map(|n| n * 2).collect();
println!("{total} {doubled:?}");`,
                options: ['6 [2, 4, 6]', '6 [1, 2, 3]', 'It doesn’t compile'],
                answer: 0,
                why: '`iter()` only looked. `into_iter()` then took the list, and nobody used `list` after that.',
            },
        ],
    },
    lifetimes: {
        compare: [
            {
                topic: 'Return part of an argument',
                php: 'makes a copy',
                js: 'shares, kept alive by the garbage collector',
                rust: 'a loan: the argument must outlive the result',
            },
            {
                topic: 'Keep a reference too long',
                php: 'fine; it stays in memory',
                js: 'fine; that’s how memory leaks start',
                rust: 'doesn’t compile',
            },
            {
                topic: 'A closure uses an outer variable',
                php: '`use ($x)` copies it; `fn` copies it',
                js: 'shares it, for as long as needed',
                rust: 'borrows it, or owns it with `move`',
            },
        ],
        predict: [
            {
                question: 'What does it print?',
                code: `let result;
{
    let body = String::from("Plan");
    result = body.as_str();
}
println!("{result}");`,
                options: ['Plan', 'nothing', 'It doesn’t compile'],
                answer: 2,
                why: '`body` is freed at the inner `}`, and `result` would look at freed memory: “`body` does not live long enough”.',
            },
            {
                question: 'One line changed. What does it print?',
                code: `let result;
{
    let body = String::from("Plan");
    result = body;
}
println!("{result}");`,
                options: ['Plan', 'nothing', 'It doesn’t compile'],
                answer: 0,
                why: 'This moves the text out of the block instead of looking at it. `result` is the owner now.',
            },
        ],
    },
    types: {
        compare: [
            {
                topic: 'No value',
                php: '`null`, anywhere',
                js: '`null` and `undefined`, anywhere',
                rust: '`None`, only where the type says `Option`',
            },
            {
                topic: 'One of several shapes',
                php: 'classes and `instanceof`',
                js: '`{ kind: "done", path }` unions',
                rust: '`enum` with data',
            },
            {
                topic: '`match` / `switch` misses a case',
                php: '`match` throws while running',
                js: '`switch` falls out silently',
                rust: 'doesn’t compile',
            },
            {
                topic: 'Optional chaining',
                php: '`$task?->user?->name`',
                js: '`task?.user?.name`',
                rust: '`task.and_then(…).map(…)`, or `if let`',
            },
            { topic: 'Fallback', php: '`$a ?? "none"`', js: '`a ?? "none"`', rust: '`a.unwrap_or("none")`' },
        ],
        predict: [
            {
                question: 'What does it print?',
                code: `let due: Option<i32> = Some(3);
let text = match due {
    Some(0) => "today".to_string(),
    Some(days) if days > 7 => "later".to_string(),
    Some(days) => format!("in {days}"),
    None => "never".to_string(),
};
println!("{text}");`,
                options: ['in 3', 'later', 'today'],
                answer: 0,
                why: 'Arms are tried from the top. `Some(0)` doesn’t fit, the condition is false, and the third one names the number `days`.',
            },
            {
                question: 'What does it print?',
                code: `let a: Option<i32> = None;
println!("{}", a.map(|n| n * 2).unwrap_or(10));`,
                options: ['10', '20', 'It panics'],
                answer: 0,
                why: '`map` on `None` does nothing and stays `None`. Then the fallback is used, not doubled.',
            },
        ],
    },
    errors: {
        compare: [
            { topic: 'Signal a failure', php: '`throw`', js: '`throw` or a rejected promise', rust: '`return Err(…)`' },
            { topic: 'Pass it up', php: 'automatic, invisible', js: 'automatic, invisible', rust: '`?`, visible' },
            { topic: 'Handle it', php: '`try` / `catch`', js: '`try` / `catch`', rust: '`match`, `if let Err(…)`' },
            {
                topic: 'Forget about it',
                php: 'goes up to the handler',
                js: 'a forgotten `await` hides it',
                rust: 'a warning: “unused `Result` that must be used”',
            },
            {
                topic: 'Can this fail?',
                php: 'read the docs',
                js: 'read the docs',
                rust: 'look at the return type',
            },
            { topic: 'Clean up', php: '`finally`', js: '`finally`', rust: 'automatic, when values drop' },
        ],
        predict: [
            {
                question: 'What does it print?',
                code: `fn parse(text: &str) -> Result<i32, std::num::ParseIntError> {
    let number = text.parse::<i32>()?;
    println!("parsed");
    Ok(number)
}

println!("{}", parse("abc").is_err());`,
                options: ['parsed, true', 'true', 'It panics'],
                answer: 1,
                why: '`?` left the function on its first line. Nothing was thrown: the caller simply received an `Err`.',
            },
            {
                question: 'What does it print?',
                code: `let all: Result<Vec<i32>, _> = ["1", "x", "3"]
    .iter()
    .map(|text| text.parse::<i32>())
    .collect();
println!("{}", all.is_err());`,
                options: ['true', 'false', 'It doesn’t compile'],
                answer: 0,
                why: '`collect` into a `Result<Vec<_>, _>` stops at the first `Err` and returns it. The type on the left chose that.',
            },
        ],
    },
    traits: {
        compare: [
            {
                topic: 'Share behaviour',
                php: 'a parent class, or a `trait` (copied in)',
                js: 'a prototype chain',
                rust: 'default methods of a trait',
            },
            {
                topic: 'A contract',
                php: '`interface`',
                js: 'TypeScript `interface`, by shape',
                rust: '`trait`, by name',
            },
            {
                topic: 'Add to someone else’s type',
                php: 'a macro, or extend it',
                js: 'change the prototype (please don’t)',
                rust: 'implement your trait for it',
            },
            {
                topic: 'Generics',
                php: 'doc comments',
                js: 'TypeScript: erased',
                rust: 'one real copy per type',
            },
            {
                topic: 'Method lookup',
                php: 'while running, every call',
                js: 'while running, every call',
                rust: 'while compiling, unless `dyn`',
            },
        ],
        predict: [
            {
                question: 'What does it print?',
                code: `trait Greet {
    fn name(&self) -> String;
    fn greet(&self) -> String {
        format!("Hi {}", self.name())
    }
}

struct User;
impl Greet for User {
    fn name(&self) -> String {
        "Peter".to_string()
    }
}

println!("{}", User.greet());`,
                options: ['Hi Peter', 'Hi User', 'It doesn’t compile'],
                answer: 0,
                why: '`greet` has a default that uses what the trait promises. `User` only had to fill in `name`.',
            },
            {
                question: 'What does it print?',
                code: `trait Shout {
    fn shout(&self) -> String;
}

impl Shout for str {
    fn shout(&self) -> String {
        self.to_uppercase() + "!"
    }
}

println!("{}", "ship".shout());`,
                options: ['SHIP!', 'ship', 'It doesn’t compile'],
                answer: 0,
                why: 'The trait is ours, so we may implement it for the standard `str`. This is how `"…".limit(40)` and `5.minutes()` work in this app.',
            },
        ],
    },
    async: {
        compare: [
            {
                topic: 'Call an async function',
                php: 'there isn’t one',
                js: 'starts at once, gives a Promise',
                rust: 'starts nothing, gives a Future',
            },
            {
                topic: 'Forget to await',
                php: '',
                js: 'it still runs; errors get lost',
                rust: 'it never runs; the compiler warns',
            },
            {
                topic: '`await` inside a `for`',
                php: 'always one by one',
                js: 'one by one',
                rust: 'one by one',
            },
            { topic: 'All together', php: '`Concurrency::run`', js: '`Promise.all`', rust: '`try_join!`, `task::map`' },
            {
                topic: 'Start it and go on',
                php: 'queue a job',
                js: 'call it without `await`',
                rust: '`task::spawn`, `task::background`',
            },
            {
                topic: 'First one wins',
                php: '',
                js: '`Promise.race` (losers go on)',
                rust: '`select!` (losers are cancelled)',
            },
            { topic: 'Cancel', php: '', js: '`AbortController`', rust: 'drop the future' },
            {
                topic: 'Where it continues',
                php: '',
                js: 'the same, only thread',
                rust: 'maybe another thread. That’s why `Send`',
            },
            {
                topic: 'Two tasks change one variable',
                php: 'can’t happen',
                js: 'safe between awaits',
                rust: 'doesn’t compile without a lock',
            },
        ],
        predict: [
            {
                question: 'In JavaScript this prints “saved”. Here?',
                code: `async fn save() {
    println!("saved");
}

#[tokio::main]
async fn main() {
    let _ = save();
    println!("end");
}`,
                options: ['saved, end', 'end', 'end, saved'],
                answer: 1,
                why: 'A Future is lazy. `save()` only built the plan; without `.await` nothing ran it.',
            },
            {
                question: 'What’s the order?',
                code: `async fn step(name: &str) {
    println!("{name}");
}

#[tokio::main]
async fn main() {
    let b = step("b");
    step("a").await;
    b.await;
}`,
                options: ['b, a', 'a, b', 'either'],
                answer: 1,
                why: 'The order of `.await` decides, not the order of the calls. In JavaScript “b” would be first.',
            },
            {
                question: 'Each call waits 100 ms. How long does the loop take?',
                code: `use std::time::Duration;
use tokio::time::{Instant, sleep};

#[tokio::main]
async fn main() {
    let started = Instant::now();
    for _ in 0..3 {
        sleep(Duration::from_millis(100)).await;
    }
    println!("about {} ms", started.elapsed().as_millis() / 100 * 100);
}`,
                options: ['about 100 ms', 'about 300 ms', 'about 0 ms'],
                answer: 1,
                why: 'One by one, as in JavaScript. This is right when each step needs the last one. Otherwise it’s the N+1 of waiting.',
            },
            {
                question: 'The futures are made first. How long now?',
                code: `use std::time::Duration;
use tokio::time::{Instant, sleep};

#[tokio::main]
async fn main() {
    let started = Instant::now();
    let a = async { sleep(Duration::from_millis(100)).await };
    let b = async { sleep(Duration::from_millis(100)).await };
    let c = async { sleep(Duration::from_millis(100)).await };
    a.await;
    b.await;
    c.await;
    println!("about {} ms", started.elapsed().as_millis() / 100 * 100);
}`,
                options: ['about 100 ms', 'about 300 ms', 'about 0 ms'],
                answer: 1,
                why: 'This JavaScript trick (make promises, await later) doesn’t work: nothing had started. Use `join!`, or `spawn` each one.',
            },
            {
                question: 'What does it print?',
                code: `use std::time::Duration;
use tokio::time::{sleep, timeout};

async fn slow() {
    println!("start");
    sleep(Duration::from_millis(500)).await;
    println!("finish");
}

#[tokio::main]
async fn main() {
    let result = timeout(Duration::from_millis(50), slow()).await;
    println!("timed out: {}", result.is_err());
    sleep(Duration::from_millis(600)).await;
}`,
                options: [
                    'start, timed out: true',
                    'start, timed out: true, finish',
                    'start, finish, timed out: false',
                ],
                answer: 0,
                why: 'The timeout dropped the future, and dropping cancels it at its current `.await`. A JavaScript promise would have gone on to print “finish”.',
            },
        ],
    },

    modules: {
        compare: [
            {
                topic: 'Finding a file',
                php: 'Composer’s autoloader, from the namespace',
                js: '`import` with a path',
                rust: 'The parent declares `mod name;`; nothing is found by itself',
            },
            {
                topic: 'Private by default?',
                php: 'No: methods are public unless marked',
                js: 'Yes: a module exports only what it says',
                rust: 'Yes, per module: `pub` to share, `pub(crate)` for this crate only',
            },
            {
                topic: 'Packages',
                php: '`composer.json` and `composer.lock`',
                js: '`package.json` and the lock file',
                rust: '`Cargo.toml` and `Cargo.lock`, with optional `features`',
            },
        ],
        predict: [
            {
                question: 'What does it print?',
                code: `mod shop {
    pub struct Cart { pub items: u32, discount: u32 }

    impl Cart {
        pub fn new(items: u32) -> Self { Cart { items, discount: 5 } }
        pub fn discount(&self) -> u32 { self.discount }
    }
}

fn main() {
    let cart = shop::Cart::new(3);
    println!("{} {}", cart.items, cart.discount());
}`,
                options: ['3 5', 'It doesn’t compile: discount is private', '3 0'],
                answer: 0,
                why: 'The field `discount` is private, but the public method can read it. Only `cart.discount` (the field) would be refused.',
            },
            {
                question: 'What happens?',
                code: `mod shop {
    pub struct Cart { pub items: u32, discount: u32 }
}

fn main() {
    let cart = shop::Cart { items: 3, discount: 0 };
    println!("{}", cart.items);
}`,
                options: ['3', 'It doesn’t compile'],
                answer: 1,
                why: 'Building a struct needs every field, and `discount` is private to `shop`. Outside code must use a constructor.',
            },
        ],
    },
    iterators: {
        compare: [
            {
                topic: '`map` and `filter`',
                php: '`array_map` builds a new array each time',
                js: '`Array.map` builds a new array each time',
                rust: 'A lazy plan; `collect()` runs it once, item by item',
            },
            {
                topic: 'Stopping early',
                php: 'A `foreach` with `break`',
                js: '`find`, `some`, or `break` in `for…of`',
                rust: '`find`, `any`, `take(n)`: later items are never touched',
            },
            {
                topic: 'The items',
                php: 'Values (objects are shared handles)',
                js: 'Values (objects are shared)',
                rust: '`iter()` lends, `iter_mut()` lends to change, `into_iter()` gives away',
            },
        ],
        predict: [
            {
                question: 'What does it print?',
                code: `let numbers = vec![1, 2, 3, 4];
let doubled = numbers.iter().map(|n| {
    println!("map {n}");
    n * 2
});
println!("before");
let first: Vec<i32> = doubled.take(2).collect();
println!("{first:?}");`,
                options: [
                    'before, map 1, map 2, [2, 4]',
                    'map 1, map 2, map 3, map 4, before, [2, 4]',
                    'before, map 1, map 2, map 3, map 4, [2, 4]',
                ],
                answer: 0,
                why: 'Nothing runs until `collect`, and `take(2)` stops after two items, so 3 and 4 are never mapped.',
            },
            {
                question: 'What does it print?',
                code: `let lines = ["1", "2", "x", "4"];
let all: Result<Vec<i32>, _> = lines.iter().map(|l| l.parse::<i32>()).collect();
let good: Vec<i32> = lines.iter().filter_map(|l| l.parse().ok()).collect();
println!("{} {:?}", all.is_err(), good);`,
                options: ['true [1, 2, 4]', 'false [1, 2, 4]', 'true [1, 2]'],
                answer: 0,
                why: 'Collecting into `Result` stops at the first error. `filter_map` with `.ok()` skips bad lines instead.',
            },
            {
                question: 'What happens?',
                code: `let names = vec![String::from("Ada"), String::from("Grace")];
let upper: Vec<String> = names.into_iter().map(|n| n.to_uppercase()).collect();
println!("{} {}", upper.len(), names.len());`,
                options: ['2 2', '2 0', 'It doesn’t compile'],
                answer: 2,
                why: '`into_iter()` takes the vector, so `names` can’t be used afterwards. `iter()` would have lent it.',
            },
        ],
    },
    macros: {
        compare: [
            {
                topic: 'Attributes',
                php: '`#[Route]`, read by reflection while running',
                js: 'Decorators, run when the class is defined',
                rust: '`#[derive]`, `#[model]`: generate code while compiling',
            },
            {
                topic: 'Format strings',
                php: '`sprintf("%s", $x)`: checked when it runs',
                js: 'Template literals',
                rust: '`format!("{x}")`: names checked while compiling',
            },
            {
                topic: 'Writing your own',
                php: 'Not possible',
                js: 'Babel plugins, rarely',
                rust: '`macro_rules!` or procedural macros; you’ll mostly just read them',
            },
        ],
        predict: [
            {
                question: 'What does it print?',
                code: `let name = "Ship";
let count = 3;
println!("{name}: {count:>3}|{:?}|{:.1}", name, 2.0 / 3.0);`,
                options: ['Ship:   3|"Ship"|0.7', 'Ship: 3|Ship|0.67', 'Ship:   3|Ship|0.7'],
                answer: 0,
                why: '`{count:>3}` pads to width 3, `{:?}` is the debug form (with quotes), `{:.1}` rounds to one decimal.',
            },
            {
                question: 'What does it print?',
                code: `macro_rules! twice {
    ($e:expr) => { $e + $e };
}

let mut calls = 0;
let mut next = || { calls += 1; 10 };
let total = twice!(next());
println!("{total} {calls}");`,
                options: ['20 2', '20 1', 'It doesn’t compile'],
                answer: 0,
                why: 'The macro pastes the expression twice, so `next()` runs twice. A function would have evaluated its argument once.',
            },
        ],
    },
    idioms: {
        compare: [
            {
                topic: 'An id',
                php: '`int $taskId`',
                js: '`taskId: number`',
                rust: '`TaskId(i64)`: a newtype that can’t be mixed up, for free',
            },
            {
                topic: 'A status',
                php: 'A backed enum, or a string',
                js: 'A union of strings',
                rust: 'An `enum` whose variants can carry their own data',
            },
            {
                topic: 'Optional arguments',
                php: 'Defaults and named arguments',
                js: 'An options object',
                rust: '`Default` plus `..Default::default()`, or a builder',
            },
        ],
        predict: [
            {
                question: 'What does it print?',
                code: `struct Email(String);

impl TryFrom<&str> for Email {
    type Error = String;
    fn try_from(text: &str) -> Result<Self, Self::Error> {
        let text = text.trim();
        if text.contains('@') { Ok(Email(text.to_lowercase())) } else { Err(format!("{text} is not an email")) }
    }
}

let good = Email::try_from(" Ada@Example.com ").map(|e| e.0);
let bad = Email::try_from("ada").map(|e| e.0);
println!("{good:?} {bad:?}");`,
                options: [
                    'Ok("ada@example.com") Err("ada is not an email")',
                    'Ok(" Ada@Example.com ") Err("ada is not an email")',
                    'It doesn’t compile',
                ],
                answer: 0,
                why: 'The check and the clean-up happen once, in `try_from`. Every `Email` after that is known to be valid.',
            },
            {
                question: 'What does it print?',
                code: `#[derive(Debug, Default)]
struct Retry { times: u32, wait_ms: u64, log: bool }

let custom = Retry { times: 5, ..Default::default() };
println!("{custom:?}");`,
                options: ['Retry { times: 5, wait_ms: 0, log: false }', 'Retry { times: 5 }', 'It doesn’t compile'],
                answer: 0,
                why: 'Every field you don’t name comes from `Retry::default()`: zeros and `false`.',
            },
        ],
    },
    testing: {
        compare: [
            {
                topic: 'Where tests live',
                php: '`tests/Feature`, `tests/Unit`',
                js: '`*.test.ts` next to the code',
                rust: '`#[cfg(test)] mod tests` in the file, and `tests/` for integration',
            },
            {
                topic: 'Assertions',
                php: '`$this->assertEquals()`',
                js: '`expect(x).toBe(y)`',
                rust: '`assert_eq!(x, y)`: a macro that prints both values',
            },
            {
                topic: 'Data providers',
                php: '`#[DataProvider]` methods',
                js: '`test.each`',
                rust: 'A `for` loop over an array of tuples',
            },
        ],
        predict: [
            {
                question: 'What does it print?',
                code: `let result = std::panic::catch_unwind(|| {
    assert_eq!(1 + 1, 3, "maths is broken");
});
println!("{}", if result.is_err() { "the test would fail" } else { "the test would pass" });`,
                options: ['the test would fail', 'the test would pass', 'It doesn’t compile'],
                answer: 0,
                why: 'A failed `assert_eq!` panics. In a `#[test]`, that panic is what marks the test as failed.',
            },
            {
                question: 'How many cases pass?',
                code: `fn is_even(n: i32) -> bool { n % 2 == 0 }

let mut passed = 0;
for (input, expected) in [(2, true), (3, false), (0, true), (-4, true)] {
    if is_even(input) == expected { passed += 1; }
}
println!("{passed}");`,
                options: ['4', '3', '2'],
                answer: 0,
                why: '`-4 % 2` is `0` in Rust (the sign follows the left side), so every case passes.',
            },
        ],
    },
    reading: {
        compare: [
            {
                topic: 'Where to start',
                php: '`composer.json`, `routes/`, `app/Models`',
                js: '`package.json` and the entry file',
                rust: '`Cargo.toml`, then `src/lib.rs` or `src/main.rs`',
            },
            {
                topic: 'Docs',
                php: 'The project’s website',
                js: 'README and type definitions',
                rust: 'docs.rs for every crate, and `cargo doc --open`',
            },
            {
                topic: 'Where a method comes from',
                php: 'The class or its parents and traits',
                js: 'The prototype chain',
                rust: 'The type’s `impl`, or a trait that must be in scope',
            },
        ],
        predict: [
            {
                question: 'What happens?',
                code: `fn main() {
    let text = String::from("a,b");
    let parts: Vec<&str> = text.split(',').collect();
    let mut out = String::new();
    write!(out, "{}", parts.len()).unwrap();
    println!("{out}");
}`,
                options: ['2', 'It doesn’t compile'],
                answer: 1,
                why: 'A trait isn’t in scope: `write!` on a `String` needs `std::fmt::Write`. Add `use std::fmt::Write;` and it prints 2.',
            },
            {
                question: 'What does it print?',
                code: `use std::fmt::Write;

fn main() {
    let mut out = String::new();
    write!(out, "{}-{}", 4, 2).unwrap();
    println!("{out}");
}`,
                options: ['4-2', 'It doesn’t compile', '42'],
                answer: 0,
                why: 'With the trait imported, `String` has the method `write!` needs.',
            },
        ],
    },
};
