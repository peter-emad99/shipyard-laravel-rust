import type { Prediction } from './behaviour';
import type { CodeRef } from './source';

/**
 * Syntax you won’t find in PHP or JavaScript, each with a real line from this app.
 * `npm run check:learning` runs every `check` and resolves every `ref`.
 */
export interface RustOnly {
    id: string;
    group: Group;
    /** The shape, as you’ll see it in code. */
    syntax: string;
    /** How to say it aloud while reading. */
    say: string;
    meaning: string;
    php: string;
    js: string;
    /** What Rust gets from doing it this way. */
    why: string;
    /** A real line from Shipyard. Entries marked `elsewhere` show `example` instead. */
    ref?: CodeRef;
    example?: string;
    elsewhere?: boolean;
    check: Prediction;
}

export const groups = [
    'Errors and missing values',
    'Patterns',
    'Ownership',
    'Types and traits',
    'Closures and async',
    'Expressions',
    'Macros and attributes',
] as const;

export type Group = (typeof groups)[number];

export const rustOnly: RustOnly[] = [
    // ─── Errors and missing values ──────────────────────────────────────────
    {
        id: 'question-mark',
        group: 'Errors and missing values',
        syntax: 'call()?',
        say: '“call it, or leave with its error”',
        meaning:
            'If the `Result` is `Ok`, take the value out and carry on. If it’s `Err`, return that error from this function right now. On an `Option`, `None` leaves the same way.',
        php: 'An exception thrown inside `call()` would pass up by itself, unseen.',
        js: 'Like `await` re-throwing a rejected promise, but visible at every call that can fail.',
        why: 'Every place that can fail is marked. Reading a function, count the `?` and you know every way out. The function must return `Result` (or `Option`) for `?` to have somewhere to send the error.',
        ref: {
            path: 'src/http/handlers/auth/session.rs',
            anchor: 'rate_limit::check(&key, limit).await??;',
            lines: 1,
            note: 'Two of them: the first `?` for “couldn’t reach the limiter”, the second for “too many attempts”.',
        },
        check: {
            question: 'What does it print?',
            code: `fn double(text: &str) -> Result<i64, std::num::ParseIntError> {
    let number: i64 = text.parse()?;
    println!("parsed {number}");
    Ok(number * 2)
}

println!("{:?}", double("x"));`,
            options: [
                'parsed 0, Ok(0)',
                'Err(ParseIntError { kind: InvalidDigit })',
                'It panics',
                'It doesn’t compile',
            ],
            answer: 1,
            why: '`parse` fails, so `?` returns the error at once. The `println!` after it never runs.',
        },
    },
    {
        id: 'unwrap-or',
        group: 'Errors and missing values',
        syntax: 'value.unwrap_or(fallback)',
        say: '“the value, or this fallback if it’s missing”',
        meaning:
            'Takes the value out of an `Option` (or `Result`), using the fallback when there’s nothing. `unwrap_or_default()` uses the type’s empty value: `0`, `""`, an empty `Vec`.',
        php: '`$input->status ?? TaskStatus::Todo`',
        js: '`input.status ?? "todo"`',
        why: 'There’s no `null` to forget about. An `Option<TaskStatus>` can’t be used as a `TaskStatus` until you say what happens when it’s missing.',
        ref: {
            path: 'src/http/handlers/project_tasks.rs',
            anchor: 'let status = input.status.unwrap_or(TaskStatus::Todo);',
            lines: 1,
            note: 'No status in the form means a new task starts as To do.',
        },
        check: {
            question: 'What does it print?',
            code: `let given: Option<u32> = None;
let note: Option<String> = None;
println!("{} [{}]", given.unwrap_or(5), note.unwrap_or_default());`,
            options: ['5 []', '0 [None]', '5 [None]', 'It panics'],
            answer: 0,
            why: '`unwrap_or(5)` gives the fallback, and the default `String` is empty.',
        },
    },
    {
        id: 'expect',
        group: 'Errors and missing values',
        syntax: 'value.expect("why this can’t fail")',
        say: '“take it out; if it’s missing, crash with this message”',
        meaning:
            'Like `unwrap()`, but the message says why the author believes it can’t fail. If they’re wrong, the program panics with that message. In a request, the framework turns the panic into a 500.',
        php: 'Like `assert()` with a message, or a `throw new LogicException` that should never happen.',
        js: 'Like `value!` in TypeScript, but checked while running.',
        why: 'Panics are for bugs, not for expected failures. When you review code, every `unwrap` and `expect` should have an obvious reason it can’t fail.',
        ref: {
            path: 'src/jobs/deliver_webhook.rs',
            anchor: '.expect("HMAC takes a key of any length")',
            lines: 1,
            note: 'Creating an HMAC only fails for impossible key lengths, and the message says so.',
        },
        check: {
            question: 'What happens?',
            code: `let id: Result<i64, _> = "12".parse::<i64>();
println!("{}", id.expect("ids are numbers") + 1);`,
            options: ['13', '121', 'It panics with “ids are numbers”', 'It doesn’t compile'],
            answer: 0,
            why: '`"12"` parses, so `expect` just takes the value out.',
        },
    },
    {
        id: 'is-some-and',
        group: 'Errors and missing values',
        syntax: 'option.is_some_and(|x| …)',
        say: '“there is one, and it …”',
        meaning:
            'True only when the `Option` has a value and the closure says true for it. Also `map`, `and_then`, `map_or`, `filter`: ways to work inside an `Option` without taking the value out.',
        php: '`$user !== null && $user->is_admin` or `$user?->is_admin === true`',
        js: '`user?.isAdmin === true`',
        why: 'The missing case is handled by the method, so you can’t forget it.',
        ref: {
            path: 'src/http/middleware/mod.rs',
            anchor: '.is_some_and(|user| user.is_admin)',
            lines: 1,
            note: 'A guest is not an admin; a signed-in user is one only if the flag says so.',
        },
        check: {
            question: 'What does it print?',
            code: `let guest: Option<u32> = None;
let adult = Some(30);
println!("{} {}", guest.is_some_and(|age| age >= 18), adult.is_some_and(|age| age >= 18));`,
            options: ['false true', 'true true', 'false false', 'It panics on None'],
            answer: 0,
            why: '`None` is never “some and …”, so it’s `false` without calling the closure.',
        },
    },

    // ─── Patterns ────────────────────────────────────────────────────────────
    {
        id: 'let-else',
        group: 'Patterns',
        syntax: 'let Some(x) = value else { return …; };',
        say: '“take x out, or else leave”',
        meaning:
            'If the pattern matches, `x` is available for the rest of the function. If not, the `else` block runs, and it must leave: `return`, `break`, `continue` or a panic.',
        php: '`$file = $field->file(); if ($file === null) { return; }`',
        js: '`const file = field.file; if (!file) return;`',
        why: 'The guard clause, with the type changed for you: after the line, `x` is a plain value, not an `Option`. The compiler checks that the `else` really leaves.',
        ref: {
            path: 'src/workflows/review_task.rs',
            anchor: 'let Some(assignee_id) = task.assignee_id else {',
            lines: 3,
            note: 'No assignee: nothing to notify, stop here. Below, `assignee_id` is an `i64`.',
        },
        check: {
            question: 'What does it print?',
            code: `fn first_word(text: &str) -> &str {
    let Some(word) = text.split_whitespace().next() else {
        return "(empty)";
    };
    word
}

println!("{} {}", first_word("ship it"), first_word("   "));`,
            options: ['ship (empty)', 'ship it (empty)', 'ship ', 'It doesn’t compile'],
            answer: 0,
            why: 'Only spaces gives `None`, so the `else` returns early.',
        },
    },
    {
        id: 'if-let',
        group: 'Patterns',
        syntax: 'if let Some(x) = value { … }',
        say: '“if it has an x, then …”',
        meaning:
            'A `match` with one arm you care about. The block runs only when the pattern fits, and `x` exists only inside it. `if let Err(error) = …` works the same way for results.',
        php: '`if (($name = $project->get("name")) !== null) { … }`',
        js: '`const name = project.name; if (name !== undefined) { … }`',
        why: 'The check and the unwrapping are one step, so you can’t use the value without checking it.',
        ref: {
            path: 'src/models/project.rs',
            anchor: 'if let Some(name) = project.get(Project::name) {',
            lines: 4,
            note: 'Only make a slug when the draft has a name.',
        },
        check: {
            question: 'What does it print?',
            code: `let ids = vec![4, 8];
if let Some(last) = ids.last() {
    println!("last {last}");
} else {
    println!("none");
}`,
            options: ['last 8', 'last Some(8)', 'none', 'It doesn’t compile'],
            answer: 0,
            why: '`last()` gives `Some(&8)`; the pattern takes the `8` out.',
        },
    },
    {
        id: 'while-let',
        group: 'Patterns',
        syntax: 'while let Some(x) = next() { … }',
        say: '“as long as there’s another x, …”',
        meaning:
            'Loops until the pattern stops matching. Usually: until a stream or iterator runs out and gives `None`.',
        php: '`while (($row = $cursor->next()) !== null) { … }`',
        js: '`for await (const row of stream) { … }`',
        why: 'The end is part of the type (`None`), not a magic value like `false` or `null`.',
        ref: {
            path: 'src/jobs/export_project.rs',
            anchor: 'while let Some(task) = tasks.try_next().await? {',
            lines: 1,
            note: 'Read tasks a page at a time until there are none left.',
        },
        check: {
            question: 'What does it print?',
            code: `let mut stack = vec![1, 2, 3];
while let Some(top) = stack.pop() {
    print!("{top} ");
}
println!("done");`,
            options: ['3 2 1 done', '1 2 3 done', 'done', 'It loops for ever'],
            answer: 0,
            why: '`pop` takes from the end, and gives `None` once the vector is empty.',
        },
    },
    {
        id: 'match-guard',
        group: 'Patterns',
        syntax: 'Pattern if condition => …',
        say: '“if it looks like this, and also …”',
        meaning:
            '`match` checks arms top to bottom. A guard (`if …` after the pattern) adds a condition; if it’s false, matching continues with the next arm. `A | B` matches either.',
        php: '`match (true) { $role === Viewer && $own => … }`, but PHP doesn’t check you covered every case.',
        js: 'A `switch` with `if`s inside each `case`.',
        why: 'The compiler checks every possible value has an arm. Add a new role and every `match` that forgot it stops compiling.',
        ref: {
            path: 'src/models/task.rs',
            anchor: 'Some(MemberRole::Viewer) if task.assignee_id == Some(user.id) => Ok(Access::allow()),',
            lines: 1,
            note: 'A viewer may update a task only when it’s assigned to them. The next arm catches every other viewer.',
        },
        check: {
            question: 'What does it print?',
            code: `fn size(n: i32) -> &'static str {
    match n {
        0 => "none",
        x if x < 0 => "negative",
        1 | 2 => "few",
        _ => "many",
    }
}

println!("{} {} {}", size(-3), size(2), size(9));`,
            options: ['negative few many', 'none few many', 'negative many many', 'It doesn’t compile'],
            answer: 0,
            why: '`-3` fails `0`, passes the guard. `2` matches `1 | 2`. `9` falls through to `_`.',
        },
    },
    {
        id: 'destructure',
        group: 'Patterns',
        syntax: 'fn store(Authenticated(user): Authenticated<User>)',
        say: '“take the user out of the wrapper, right in the arguments”',
        meaning:
            'A pattern can go wherever a name can: in `let`, in a function’s arguments, in a closure. `Authenticated(user)` unpacks a wrapper struct; `let (a, b) = …` unpacks a tuple; `Approved { reviewer_id }` unpacks a variant.',
        php: '`[$a, $b] = $pair;` for arrays only.',
        js: '`function store({ user }) { … }` and `const [a, b] = pair`',
        why: 'Wrapper types are cheap in Rust, so the framework hands you `Authenticated<User>` (proof someone is signed in) and you unpack it in the signature.',
        ref: {
            path: 'src/http/handlers/project_archives.rs',
            anchor: 'pub async fn store(Authenticated(user): Authenticated<User>, mut project: Project)',
            lines: 1,
            note: 'The handler gets the signed-in `user` directly. The type says a guest can’t reach this.',
        },
        check: {
            question: 'What does it print?',
            code: `struct Id(i64);

fn show(Id(number): Id, (x, y): (i32, i32)) {
    println!("{number} at {x},{y}");
}

show(Id(7), (1, 2));`,
            options: ['7 at 1,2', 'Id(7) at (1, 2)', 'It doesn’t compile'],
            answer: 0,
            why: 'Both arguments are patterns: the struct and the tuple are unpacked before the body runs.',
        },
    },
    {
        id: 'matches',
        group: 'Patterns',
        syntax: 'matches!(value, A | B)',
        say: '“is it one of these?”',
        meaning: 'A yes/no `match`: true when the value fits the pattern. Patterns can have guards too.',
        php: '`in_array($this, [Done, Failed], true)`',
        js: '`[DONE, FAILED].includes(this)`',
        why: 'It works with any pattern, including variants that carry data.',
        ref: {
            path: 'src/actions/export_progress.rs',
            anchor: 'matches!(self, Self::Done | Self::Failed)',
            lines: 1,
            note: 'An export is finished when it’s done or failed. `Writing { .. }` isn’t.',
        },
        check: {
            question: 'What does it print?',
            code: `enum Step { Writing(u8), Done }

let steps = [Step::Writing(50), Step::Writing(100), Step::Done];
for step in steps {
    print!("{} ", matches!(step, Step::Writing(p) if p == 100) || matches!(step, Step::Done));
}
println!();`,
            options: ['false true true', 'false false true', 'true true true', 'It doesn’t compile'],
            answer: 0,
            why: 'Only `Writing(100)` passes the guard, and `Done` matches the second check.',
        },
    },

    // ─── Ownership ──────────────────────────────────────────────────────────
    {
        id: 'borrow-marks',
        group: 'Ownership',
        syntax: '&value   &mut value   *reference',
        say: '“lend it to read”, “lend it to change”, “the value behind the loan”',
        meaning:
            '`&` lends a value without giving it away; `&mut` lends it so it may be changed, and nobody else may look meanwhile. `*` goes from the loan to the value. Method calls add `&` and `*` for you.',
        php: 'Objects are always shared handles, so any function may change them. `&$x` is the nearest.',
        js: 'Objects are always shared; nothing stops a function from changing one.',
        why: 'The signature tells you who may change what. `fn channels(&self, …, channels: &mut Selected)` may change `channels` and only read `self`.',
        ref: {
            path: 'src/notifications.rs',
            anchor: 'fn channels(&self, user: &User, channels: &mut Selected<Self, User>) {',
            lines: 1,
            note: 'Reads the notification and the user, and fills in the channels it chooses.',
        },
        check: {
            question: 'What does it print?',
            code: `fn add_one(n: &mut i32) {
    *n += 1;
}

let mut count = 1;
add_one(&mut count);
add_one(&mut count);
println!("{count}");`,
            options: ['3', '1', '2', 'It doesn’t compile'],
            answer: 0,
            why: 'Each call changes `count` itself through the loan.',
        },
    },
    {
        id: 'mut-binding',
        group: 'Ownership',
        syntax: 'let mut x   vs   x: &mut T',
        say: '“I may change my own x” vs “I may change what I was lent”',
        meaning:
            '`mut` before a name lets that variable change. `&mut` in a type is a loan that allows changes. A function can take `mut task: Task`: it owns the task and changes its own copy.',
        php: 'Everything is changeable by default.',
        js: '`const` vs `let`, but `const` objects can still be changed inside. In Rust they can’t.',
        why: 'Nothing changes unless it says `mut` somewhere. When a value is surprising, search for `mut`.',
        ref: {
            path: 'src/actions/tasks.rs',
            anchor: 'pub async fn complete(mut task: Task, actor: &User)',
            lines: 1,
            note: 'Owns the task and changes it (`mut task`); only looks at the actor (`&User`).',
        },
        check: {
            question: 'What happens?',
            code: `let names = vec!["Ada"];
names.push("Grace");
println!("{}", names.len());`,
            options: ['2', '1', 'It doesn’t compile'],
            answer: 2,
            why: '`names` isn’t `mut`, so `push`, which needs `&mut self`, is refused: “cannot borrow `names` as mutable”.',
        },
    },
    {
        id: 'static-lifetime',
        group: 'Ownership',
        syntax: "&'static str",
        say: '“text that lives as long as the program”',
        meaning:
            "A lifetime says how long a loan is valid. `'static` means for ever: string literals are inside the program file, so they never go away. You’ll also see `'a` and `'_`, which connect a returned loan to an argument.",
        php: 'No such idea: the garbage collector keeps things alive.',
        js: 'No such idea: the garbage collector keeps things alive.',
        why: 'Returning a loan is free (nothing is copied), and the lifetime proves the loan can’t outlive what it points at.',
        ref: {
            path: 'src/http/handlers/dashboard.rs',
            anchor: "fn tips() -> Vec<&'static str> {",
            lines: 6,
            note: 'The tips are literals in the program, so the list can just point at them.',
        },
        check: {
            question: 'What happens?',
            code: `fn longest<'a>(a: &'a str, b: &'a str) -> &'a str {
    if b.len() > a.len() { b } else { a }
}

println!("{}", longest("ship", "release"));`,
            options: ['release', 'ship', 'It doesn’t compile'],
            answer: 0,
            why: "`'a` says the result lives as long as both inputs. With literals that’s for ever, so it’s fine.",
        },
    },

    // ─── Types and traits ───────────────────────────────────────────────────
    {
        id: 'turbofish',
        group: 'Types and traits',
        syntax: 'call::<Type>()',
        say: '“call it, for this type”',
        meaning:
            'Fills in a generic type by hand when Rust can’t work it out. Nicknamed the turbofish because `::<>` looks like a fish. Often you can write the type on the variable instead: `let n: i64 = text.parse()?`.',
        php: 'No generics at runtime. A docblock `@return Collection<User>` comes nearest.',
        js: 'TypeScript’s `useState<number>()`, but here the type changes what the code does.',
        why: 'The same function can do different work depending on the type: `parse::<i64>()` and `parse::<f64>()` run different code.',
        ref: {
            path: 'src/app.rs',
            anchor: '.status::<ProjectArchived>(423)',
            lines: 1,
            note: 'Which error type gets the 423 status. There’s no value to infer it from, so it’s written out.',
        },
        check: {
            question: 'What does it print?',
            code: `let a = "7".parse::<i64>().unwrap();
let b = "7".parse::<f64>().unwrap();
println!("{} {:?}", a / 2, b / 2.0);`,
            options: ['3 3.5', '3.5 3.5', '3 3', 'It doesn’t compile'],
            answer: 0,
            why: 'The same text becomes an integer (whole-number division) or a float, depending on the type asked for.',
        },
    },
    {
        id: 'impl-trait-for',
        group: 'Types and traits',
        syntax: 'impl Trait for Type { … }',
        say: '“Type keeps Trait’s promise, like this”',
        meaning:
            '`impl Type { … }` adds a type’s own functions. `impl Trait for Type { … }` makes it fulfil a trait (an interface), written separately from the struct. `Self` means the type being implemented.',
        php: '`class Preferences implements Defaultable`, written inside the class.',
        js: 'Nearest is a class implementing a TypeScript interface.',
        why: 'You can add a trait to a type after the fact, in your own crate, even to a type you didn’t write (if the trait is yours).',
        ref: {
            path: 'src/models/user.rs',
            anchor: 'impl Default for Preferences {',
            lines: 9,
            note: 'What new preferences look like. `Preferences::default()` and `unwrap_or_default()` use it.',
        },
        check: {
            question: 'What does it print?',
            code: `struct Task { title: String }

impl std::fmt::Display for Task {
    fn fmt(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result {
        write!(f, "Task: {}", self.title)
    }
}

let task = Task { title: "Ship".into() };
println!("{task} / {}", task.to_string().len());`,
            options: ['Task: Ship / 10', 'Task { title: "Ship" } / 10', 'Task: Ship / 4', 'It doesn’t compile'],
            answer: 0,
            why: 'Implementing `Display` gives `{}` printing and `to_string()` for free. “Task: Ship” is 10 characters.',
        },
    },
    {
        id: 'impl-trait-arg',
        group: 'Types and traits',
        syntax: 'fn new(title: impl Into<String>)   fn mail() -> impl Mailable',
        say: '“any type that can become a String”, “some type that is a Mailable”',
        meaning:
            'In an argument, `impl Trait` accepts any type with that trait. In a return type, it returns one specific type without naming it. The compiler makes a copy of the function for each type used, so it costs nothing at runtime.',
        php: 'A union type `string|Stringable`, or an interface type hint.',
        js: 'A TypeScript parameter typed as an interface.',
        why: 'Callers can pass `"text"` or a `String` from `format!` and the function converts once, inside.',
        ref: {
            path: 'src/notifications.rs',
            anchor: 'pub fn new(title: impl Into<String>, body: impl Into<String>, url: Option<String>) -> Self {',
            lines: 1,
            note: 'Pass a literal or a `format!` result; `.into()` inside turns either into a `String`.',
        },
        check: {
            question: 'What does it print?',
            code: `fn shout(text: impl Into<String>) -> String {
    let mut text: String = text.into();
    text.push('!');
    text
}

println!("{} {}", shout("hi"), shout(String::from("go")));`,
            options: ['hi! go!', 'hi go', 'It doesn’t compile: two different types'],
            answer: 0,
            why: '`&str` and `String` both implement `Into<String>`, so both calls work.',
        },
    },
    {
        id: 'dyn-trait',
        group: 'Types and traits',
        syntax: 'Inject<dyn FileScanner>',
        say: '“some FileScanner, chosen while running”',
        meaning:
            '`dyn Trait` is a value whose exact type is only known at runtime, called through a table of functions. It always sits behind a pointer: `Box<dyn …>`, `Arc<dyn …>`, `&dyn …`, or the framework’s `Inject<dyn …>`.',
        php: 'Type-hinting an interface and letting the container choose the class.',
        js: 'Any object with the right methods (duck typing).',
        why: '`impl Trait` is decided when compiling; `dyn Trait` when running. Use `dyn` when the choice is made by configuration, as with the scanner.',
        ref: {
            path: 'src/http/handlers/task_attachments.rs',
            anchor: 'scanner: Inject<dyn FileScanner>,',
            lines: 1,
            note: 'The handler only knows the promise. `#[singleton(as = dyn FileScanner)]` decides which type it gets.',
        },
        check: {
            question: 'What does it print?',
            code: `trait Speak { fn word(&self) -> &'static str; }
struct Dog;
struct Cat;
impl Speak for Dog { fn word(&self) -> &'static str { "woof" } }
impl Speak for Cat { fn word(&self) -> &'static str { "meow" } }

let pets: Vec<Box<dyn Speak>> = vec![Box::new(Dog), Box::new(Cat)];
for pet in &pets {
    print!("{} ", pet.word());
}
println!();`,
            options: ['woof meow', 'It doesn’t compile: a Vec holds one type', 'meow woof'],
            answer: 0,
            why: 'Each element is a `Box<dyn Speak>`, so the vector holds one type. The call finds the right `word` at runtime.',
        },
    },
    {
        id: 'as-cast',
        group: 'Types and traits',
        syntax: 'value as u32',
        say: '“treat it as a u32”',
        meaning:
            'Converts between number types. Rust never converts numbers by itself, not even `i32` to `i64`. `as` can cut values that don’t fit; `u32::try_from(x)?` refuses instead.',
        php: '`(int) $x`, though PHP mostly converts on its own.',
        js: 'There’s only one number type, so nothing to convert.',
        why: 'Every conversion is visible, so you can see where a large number could be cut.',
        ref: {
            path: 'src/models/task.rs',
            anchor: 'status: statuses[fake.number(0..statuses.len() as u32) as usize],',
            lines: 1,
            note: 'A length is a `usize`, the faker wants a `u32`, and indexing needs a `usize` again.',
        },
        check: {
            question: 'What does it print?',
            code: `let big: i32 = 300;
println!("{} {}", big as u8, u8::try_from(big).is_err());`,
            options: ['44 true', '300 false', '255 true', 'It panics'],
            answer: 0,
            why: '`as u8` keeps the low 8 bits (300 − 256 = 44). `try_from` refuses instead.',
        },
    },

    // ─── Closures and async ─────────────────────────────────────────────────
    {
        id: 'closure',
        group: 'Closures and async',
        syntax: '|row| row.0 == status',
        say: '“given a row, is its first field the status?”',
        meaning:
            'A closure: arguments between bars, then one expression or a `{ block }`. It can use variables around it. `.0` and `.1` read a tuple’s fields by position.',
        php: '`fn ($row) => $row[0] === $status`',
        js: '`row => row[0] === status`',
        why: 'Same idea as JavaScript. The difference is that Rust decides whether the closure borrows or takes the variables it uses.',
        ref: {
            path: 'src/http/handlers/dashboard.rs',
            anchor: 'let count = counts.iter().find(|row| row.0 == status).map_or(0, |row| row.1);',
            lines: 1,
            note: 'Find the row for this status and take its count, or 0 if there’s none.',
        },
        check: {
            question: 'What does it print?',
            code: `let limit = 2;
let small: Vec<i32> = vec![1, 2, 3, 4].into_iter().filter(|n| *n <= limit).collect();
println!("{small:?}");`,
            options: ['[1, 2]', '[3, 4]', '[1, 2, 3, 4]', 'It doesn’t compile'],
            answer: 0,
            why: 'The closure borrows `limit` from around it. `*n` because `filter` lends each item.',
        },
    },
    {
        id: 'move-closure',
        group: 'Closures and async',
        syntax: 'async move || …   async move { … }',
        say: '“a closure (or async block) that takes what it uses with it”',
        meaning:
            '`move` makes the closure own the variables it uses instead of borrowing them. Needed when it runs later, after the function that made it has returned: a lazy prop, a background task, a thread.',
        php: '`function () use ($id) { … }` copies `$id` in. That’s every PHP closure.',
        js: 'Every closure keeps its variables alive. JavaScript has nothing like `move` because the garbage collector handles it.',
        why: 'Without a garbage collector, something must own the data while the closure waits. `move` says: the closure does.',
        ref: {
            path: 'src/http/handlers/task_attachments.rs',
            anchor: 'task::background(async move { storage::delete(&path).await })?;',
            lines: 1,
            note: 'The delete runs after the response is sent, so the block takes `path` with it.',
        },
        check: {
            question: 'What does it print?',
            code: `let name = String::from("export");
let job = std::thread::spawn(move || format!("{name} done"));
println!("{}", job.join().unwrap());`,
            options: ['export done', ' done', 'It doesn’t compile: the thread may outlive `name`'],
            answer: 0,
            why: '`move` gives `name` to the thread, so it lives as long as the thread needs it. Without `move` it wouldn’t compile.',
        },
    },
    {
        id: 'await-postfix',
        group: 'Closures and async',
        syntax: 'query.get().await?',
        say: '“run the query, wait for it, or leave with its error”',
        meaning:
            '`.await` goes after the expression, so a chain reads left to right. A future does nothing until it’s awaited, unlike a JavaScript promise, which starts at once.',
        php: 'No await. Every call blocks the worker until it’s done.',
        js: '`await query.get()`, written before, and the promise already started.',
        why: 'Postfix `.await` chains with `?` and method calls: `client.get(url).send().await?.json().await?`.',
        ref: {
            path: 'src/models/task.rs',
            anchor: '.query(|members| members.filter(Membership::role.ne(MemberRole::Viewer)))',
            lines: 3,
            note: 'Build the query, `.get()` it, wait, and pass up any database error.',
        },
        check: {
            question: 'What does it print?',
            code: `async fn greet() -> &'static str {
    println!("running");
    "hi"
}

#[tokio::main]
async fn main() {
    let later = greet();
    println!("made");
    println!("{}", later.await);
}`,
            options: ['made, running, hi', 'running, made, hi', 'made, hi'],
            answer: 0,
            why: 'Calling `greet()` only builds the future. It runs at `.await`, after “made”.',
        },
    },

    // ─── Expressions ─────────────────────────────────────────────────────────
    {
        id: 'last-line',
        group: 'Expressions',
        syntax: 'fn f() -> T { …; value }',
        say: '“…and the result is value”',
        meaning:
            'A block’s last line without a `;` is its value. That’s how functions usually return, and how `if`, `match` and `{ }` blocks give values. A `;` turns it into a statement and the value becomes `()`.',
        php: 'Only `match` and `fn () =>` give values; functions need `return`.',
        js: 'Only arrow functions without braces return their expression.',
        why: '`let x = if … { a } else { b };` replaces the ternary, and `match` replaces `switch` plus temporary variables.',
        ref: {
            path: 'src/models/project.rs',
            anchor: "pub fn label(self) -> &'static str {",
            note: 'No `return`: the `match` is the last expression, so its value is the result.',
        },
        check: {
            question: 'What does it print?',
            code: `let score = 72;
let grade = if score >= 90 { "A" } else if score >= 70 { "B" } else { "C" };
let size = { let words = ["a", "b"]; words.len() * 10 };
println!("{grade} {size}");`,
            options: ['B 20', 'B 2', 'A 20', 'It doesn’t compile'],
            answer: 0,
            why: 'The `if` gives `"B"`, and the block’s last line (`words.len() * 10`) is its value.',
        },
    },
    {
        id: 'unit',
        group: 'Expressions',
        syntax: '()   Ok(())',
        say: '“nothing”, “it worked, and there’s nothing to give back”',
        meaning:
            '`()` is the empty value, Rust’s `void`. A function without `->` returns it. `Result<()>` means “may fail, gives nothing back when it works”, so it ends with `Ok(())`.',
        php: '`: void`',
        js: '`undefined`',
        why: 'It’s a real value, so `Result<(), Error>` is just a normal `Result`.',
        ref: {
            path: 'src/models/project.rs',
            anchor: 'async fn creating(project: &mut Draft<Self>) -> laravel::Result<()> {',
            note: 'The hook changes the draft and gives nothing back, so it ends with `Ok(())`.',
        },
        check: {
            question: 'What does it print?',
            code: `fn save(ok: bool) -> Result<(), String> {
    if !ok {
        return Err("disk full".into());
    }
    Ok(())
}

println!("{:?} {:?}", save(true), save(false));`,
            options: ['Ok(()) Err("disk full")', 'Ok Err', 'true false'],
            answer: 0,
            why: '`{:?}` prints the debug form: the unit value shows as `()`.',
        },
    },
    {
        id: 'range',
        group: 'Expressions',
        syntax: '0..14   0..=13   ..',
        say: '“from 0 up to 14, not including it”',
        meaning:
            '`a..b` is a range that excludes `b`; `a..=b` includes it. In a pattern, `..` means “the rest”: `Done { .. }` ignores the fields.',
        php: '`range(0, 13)`',
        js: 'No built-in range; `Array.from({ length: 14 }, (_, i) => i)`.',
        why: 'Ranges are lazy values you can loop over or chain, without building an array.',
        ref: {
            path: 'src/reports.rs',
            anchor: 'Ok((0..THROUGHPUT_DAYS)',
            lines: 2,
            note: 'One entry for each of the 14 days, turned into dates.',
        },
        check: {
            question: 'What does it print?',
            code: `let a: Vec<i32> = (1..4).collect();
let b: i32 = (1..=4).sum();
println!("{a:?} {b}");`,
            options: ['[1, 2, 3] 10', '[1, 2, 3, 4] 10', '[1, 2, 3] 6', '[0, 1, 2, 3] 10'],
            answer: 0,
            why: '`1..4` stops before 4; `1..=4` includes it: 1 + 2 + 3 + 4 = 10.',
        },
    },

    // ─── Macros and attributes ──────────────────────────────────────────────
    {
        id: 'macro',
        group: 'Macros and attributes',
        syntax: 'name!(…)   name![…]   name! { … }',
        say: '“expand name here”',
        meaning:
            'A macro writes code for you while compiling. The `!` tells you it isn’t a normal function, so it may take things a function can’t: a format string checked at compile time (`format!`), JSON syntax (`json!`), field lists (`create!`, `props!`).',
        php: 'No equivalent. Closest are helpers like `compact()` that work with names.',
        js: 'No equivalent. Closest are tagged templates.',
        why: 'Mistakes in the macro’s input are compile errors, not runtime errors. `format!("{nmae}")` doesn’t compile.',
        ref: {
            path: 'src/http/handlers/dashboard.rs',
            anchor: 'json!({ "status": status, "count": count })',
            lines: 1,
            note: '`json!` takes JSON syntax and builds a `serde_json::Value`.',
        },
        check: {
            question: 'What does it print?',
            code: `let items = vec![1, 2, 3];
let text = format!("{} items, first {:?}", items.len(), items.first());
println!("{text}");`,
            options: ['3 items, first Some(1)', '3 items, first 1', 'It doesn’t compile'],
            answer: 0,
            why: '`vec!` builds the vector, `format!` builds the text. `first()` gives an `Option`, shown with `{:?}`.',
        },
    },
    {
        id: 'attribute',
        group: 'Macros and attributes',
        syntax: '#[derive(…)]   #[model]   #[laravel::test]',
        say: '“an instruction about the next item”',
        meaning:
            'An attribute sits above an item and changes or adds to it. `#[derive(Debug, Clone)]` writes standard trait impls. Framework attributes like `#[model]` or `#[validate(…)]` generate code from the struct. `#[cfg(test)]` includes the item only in tests.',
        php: 'PHP 8 attributes (`#[Route(…)]`), but PHP reads them while running. Rust uses them while compiling.',
        js: 'Decorators (`@Component`).',
        why: 'Generated code is checked like code you wrote, and costs nothing at runtime.',
        ref: {
            path: 'src/http/handlers/project_tasks.rs',
            anchor: '#[validate(bail, required, max_length(160))]',
            lines: 2,
            note: 'The rules live on the field. Getting a `Valid<NewTask>` proves they passed.',
        },
        check: {
            question: 'What does it print?',
            code: `#[derive(Debug, Clone, PartialEq)]
struct Tag { name: String }

let a = Tag { name: "bug".into() };
let b = a.clone();
println!("{:?} {}", b, a == b);`,
            options: ['Tag { name: "bug" } true', 'Tag true', 'It doesn’t compile: no `==` for Tag'],
            answer: 0,
            why: '`derive` wrote `Debug` (the `{:?}` form), `Clone` and `PartialEq` (`==`) for you.',
        },
    },

    // ─── You’ll see this elsewhere ──────────────────────────────────────────
    {
        id: 'shadowing',
        group: 'Expressions',
        elsewhere: true,
        syntax: 'let id = id.trim();',
        say: '“from here on, id means the trimmed one”',
        meaning:
            'A new `let` with the same name hides the old variable. Often used to change a value’s type step by step: text, then trimmed text, then a number.',
        php: 'Re-assigning `$id`, which can change its type silently.',
        js: '`let` can’t be declared twice in the same scope.',
        why: 'The old value can’t be used by mistake, and each step can have its own type without new names.',
        example: `let id = "  42 ";
let id = id.trim();
let id: i64 = id.parse()?;`,
        check: {
            question: 'What does it print?',
            code: `let id = " 42 ";
let id = id.trim();
let id: i64 = id.parse().unwrap();
println!("{}", id + 1);`,
            options: ['43', '" 42 "1', 'It doesn’t compile: id is declared three times'],
            answer: 0,
            why: 'Each `let` makes a new variable; the last one is an `i64`.',
        },
    },
    {
        id: 'where',
        group: 'Types and traits',
        elsewhere: true,
        syntax: 'fn f<T>(x: T) where T: Display + Clone',
        say: '“for any T, as long as T can be shown and cloned”',
        meaning:
            '`<T>` declares a type parameter. `T: Trait` (inline or in a `where` clause) limits it to types with that trait. `impl<T> Trait for Wrapper<T>` implements a trait for every `T`.',
        php: 'Templates in docblocks only.',
        js: 'TypeScript’s `<T extends Shape>`.',
        why: 'The function body may only use what the bounds promise, and each type used gets its own fast copy.',
        example: `fn describe<T>(items: &[T]) -> String
where
    T: std::fmt::Display,
{
    items.iter().map(|item| item.to_string()).collect::<Vec<_>>().join(", ")
}`,
        check: {
            question: 'What does it print?',
            code: `fn describe<T>(items: &[T]) -> String
where
    T: std::fmt::Display,
{
    items.iter().map(|item| item.to_string()).collect::<Vec<_>>().join(", ")
}

println!("{} | {}", describe(&[1, 2]), describe(&["a", "b"]));`,
            options: ['1, 2 | a, b', '[1, 2] | ["a", "b"]', 'It doesn’t compile'],
            answer: 0,
            why: 'Numbers and `&str` both implement `Display`, so both calls are allowed.',
        },
    },
    {
        id: 'arc-mutex',
        group: 'Ownership',
        elsewhere: true,
        syntax: 'Arc<Mutex<T>>',
        say: '“shared ownership, of a value behind a lock”',
        meaning:
            '`Arc` lets several threads own the same value (counted references). `Mutex` lets only one change it at a time; `.lock()` waits for your turn. In web apps, the framework usually holds shared state for you.',
        php: 'No equivalent: every request has its own memory.',
        js: 'No equivalent: one thread, so no locks.',
        why: 'The types say exactly how a value is shared, and the compiler refuses unsafe sharing between threads.',
        example: `let hits = Arc::new(Mutex::new(0));
let hits2 = Arc::clone(&hits);
thread::spawn(move || *hits2.lock().unwrap() += 1);`,
        check: {
            question: 'What does it print?',
            code: `use std::sync::{Arc, Mutex};

fn main() {
    let hits = Arc::new(Mutex::new(0));
    let workers: Vec<_> = (0..4)
        .map(|_| {
            let hits = Arc::clone(&hits);
            std::thread::spawn(move || *hits.lock().unwrap() += 1)
        })
        .collect();
    for worker in workers {
        worker.join().unwrap();
    }
    println!("{}", *hits.lock().unwrap());
}`,
            options: ['4', 'Anything from 1 to 4', '0', 'It doesn’t compile'],
            answer: 0,
            why: 'The lock makes each `+= 1` happen one at a time, and `join` waits for every thread.',
        },
    },
    {
        id: 'loop-break-value',
        group: 'Expressions',
        elsewhere: true,
        syntax: "let x = loop { break value; }   'outer: for …",
        say: '“loop until you break out with the answer”',
        meaning:
            "`loop` runs for ever until `break`, and `break value` makes the loop give that value. A label like `'outer:` lets an inner loop `break 'outer` or `continue 'outer`.",
        php: '`break 2;` for nested loops; loops never give values.',
        js: 'Labels exist (`outer:`), but loops never give values.',
        why: 'A search or retry loop gives its result directly, without a mutable variable set from inside.',
        example: `let found = 'rows: loop {
    for cell in next_row() {
        if cell == target { break 'rows cell; }
    }
};`,
        check: {
            question: 'What does it print?',
            code: `let mut n = 1;
let first_big = loop {
    n *= 3;
    if n > 20 {
        break n;
    }
};
println!("{first_big}");`,
            options: ['27', '9', '20', 'It loops for ever'],
            answer: 0,
            why: '3, 9, 27: the first value over 20 leaves the loop and becomes `first_big`.',
        },
    },
    {
        id: 'struct-update',
        group: 'Expressions',
        elsewhere: true,
        syntax: 'Config { port: 80, ..Default::default() }',
        say: '“port 80, and everything else from the default”',
        meaning: '`..other` at the end of a struct literal fills every field you didn’t name from another value.',
        php: '`array_merge($defaults, ["port" => 80])`',
        js: '`{ ...defaults, port: 80 }`, but here the spread goes last and only fills what’s missing.',
        why: 'Works with any struct and keeps every field typed.',
        example: `let config = Config {
    port: 80,
    ..Default::default()
};`,
        check: {
            question: 'What does it print?',
            code: `#[derive(Debug, Default)]
struct Config { port: u16, debug: bool, name: String }

let config = Config { port: 80, ..Default::default() };
println!("{config:?}");`,
            options: ['Config { port: 80, debug: false, name: "" }', 'Config { port: 80 }', 'It doesn’t compile'],
            answer: 0,
            why: 'The other fields come from `Config::default()`: `false` and an empty `String`.',
        },
    },
    {
        id: 'raw-string',
        group: 'Expressions',
        elsewhere: true,
        syntax: 'r#"…"#   b"…"   \'c\'',
        say: '“raw text, quotes and all”, “bytes”, “one character”',
        meaning:
            '`r"…"` ignores backslashes; `r#"…"#` may also contain `"`. `b"…"` is bytes, not text. Single quotes are one `char`, never a string.',
        php: "Nowdoc `<<<'EOT'` is the nearest to raw strings. Single and double quotes are both strings.",
        js: 'Template literals with `String.raw`. Single and double quotes are both strings.',
        why: 'Regexes and SQL can be written without doubling every backslash.',
        example: 'let pattern = r#"^"(\\w+)"$"#;',
        check: {
            question: 'What does it print?',
            code: `let raw = r#"say "hi"\\n"#;
println!("{} {}", raw.len(), 'a' as u32);`,
            options: ['10 97', '9 97', '10 a', 'It doesn’t compile'],
            answer: 0,
            why: 'In a raw string `\\n` stays two characters: `say "hi"\\n` is 10. `\'a\'` is a `char` with code 97.',
        },
    },
];

export const rustOnlyById = new Map(rustOnly.map((entry) => [entry.id, entry]));

/** Marks to look for in any snippet, linked to the entry that explains them. */
export const marks: { label: string; pattern: RegExp; entry: string }[] = [
    { label: '?', pattern: /[\w)\]?]\?(?!\?)/, entry: 'question-mark' },
    { label: '.await', pattern: /\.await\b/, entry: 'await-postfix' },
    { label: 'let … else', pattern: /\blet\s+[^=;]+=[^;]*\belse\s*\{/, entry: 'let-else' },
    { label: 'if let', pattern: /\bif let\b/, entry: 'if-let' },
    { label: 'while let', pattern: /\bwhile let\b/, entry: 'while-let' },
    { label: 'match guard', pattern: /\bif\b[^{}\n]*=>/, entry: 'match-guard' },
    { label: 'matches!', pattern: /\bmatches!/, entry: 'matches' },
    { label: '&mut', pattern: /&mut\b/, entry: 'borrow-marks' },
    { label: 'mut', pattern: /\blet mut\b|[(,]\s*mut\s+[a-z_]/, entry: 'mut-binding' },
    { label: '&', pattern: /&(?!&|mut\b)[\w'(]/, entry: 'borrow-marks' },
    { label: "'a", pattern: /'static\b|[&<]'[a-z_]\b/, entry: 'static-lifetime' },
    { label: '::<T>', pattern: /::</, entry: 'turbofish' },
    { label: 'impl … for', pattern: /\bimpl\b[^{]*\bfor\b/, entry: 'impl-trait-for' },
    { label: 'impl Trait', pattern: /[:>]\s*impl\s+[A-Z]/, entry: 'impl-trait-arg' },
    { label: 'dyn', pattern: /\bdyn\s+[A-Z]/, entry: 'dyn-trait' },
    { label: 'as', pattern: /\bas\s+(u|i|f)(8|16|32|64|128|size)\b/, entry: 'as-cast' },
    { label: 'move', pattern: /\bmove\b/, entry: 'move-closure' },
    { label: '|x|', pattern: /\|\s*[\w&(][\w\s,:&()]*\|/, entry: 'closure' },
    { label: '()', pattern: /\(\(\)\)|->\s*\(\)|<\(\)[,>]/, entry: 'unit' },
    { label: '..', pattern: /\.\.=?\w|\{\s*\.\.\s*\}/, entry: 'range' },
    { label: 'macro!', pattern: /\b[a-z_]+!\s*[([{]/, entry: 'macro' },
    { label: '#[…]', pattern: /#\[/, entry: 'attribute' },
    { label: 'unwrap_or', pattern: /\.unwrap_or(_default|_else)?\(/, entry: 'unwrap-or' },
    { label: 'expect', pattern: /\.(expect|unwrap)\(/, entry: 'expect' },
    { label: 'is_some_and', pattern: /\.(is_some_and|is_ok_and|map_or|and_then)\(/, entry: 'is-some-and' },
];

/** The entries a snippet uses, in the order of `marks`, without repeats. */
export function marksIn(code: string): { label: string; entry: string }[] {
    const seen = new Set<string>();
    return marks.filter(({ pattern, entry }) => {
        if (seen.has(entry) || !pattern.test(code)) return false;
        seen.add(entry);
        return true;
    });
}

export const rustOnlyUrl = (id: string) => `/rust/reference#${id}`;
