import type { Lesson } from './course';
import { outline } from './outline';

/** The lessons added after the first nine. `course.ts` merges them in `outline.ts` order. */

const book = (page: string, label: string) => ({ label, href: `https://doc.rust-lang.org/book/${page}.html` });

export const moreLessons: Lesson[] = [
    // ─── Modules, crates and Cargo ──────────────────────────────────────────
    {
        id: 'modules',
        title: outline.modules,
        question: 'Where does this name come from, and who is allowed to use it?',
        intro: 'In PHP, Composer’s autoloader finds a class from its namespace and file name. Rust has no autoloader: every file is declared by its parent with `mod`, every name is brought in with `use`, and nothing outside a module can see an item unless it says `pub`.',
        php: {
            code: `// composer.json maps App\\ to app/, so this just works:
namespace App\\Http\\Controllers;

use App\\Models\\Task;          // found by the autoloader

class TaskController {
    private function helper() {} // private to the class
}`,
            note: 'The file system decides what exists. Visibility is per class: public, protected, private.',
        },
        why: [
            'A crate is one compiled unit: this app is one crate, `laravel-rust` is another. `Cargo.toml` is your `composer.json`; `Cargo.lock` is `composer.lock`.',
            'Modules form a tree that starts at `src/lib.rs` (or `main.rs`). A file only exists to the compiler if its parent says `mod name;`.',
            'Privacy is per module, not per type: everything is private to its module unless marked `pub`. `pub(crate)` means “anywhere in this crate, but not outside it”.',
            '`use` only makes a short name. `crate::models::Task` always works; `use crate::models::Task;` lets you write `Task`.',
        ],
        diagram: {
            caption: 'How `use app::models::Task` finds the struct',
            steps: [
                {
                    code: '// src/lib.rs\npub mod models;',
                    note: 'The crate root declares the `models` module, so the compiler reads `src/models/mod.rs`.',
                    columns: [
                        { title: 'src/lib.rs', boxes: [{ name: 'pub mod models', value: '', kind: 'owner' }] },
                        { title: 'src/models/mod.rs', boxes: [] },
                        { title: 'src/models/task.rs', boxes: [] },
                    ],
                },
                {
                    code: '// src/models/mod.rs\nmod task;\npub use task::Task;',
                    note: '`mod task;` is private: other code can’t write `models::task::Task`. `pub use` re-exports just the type, so it’s `models::Task`.',
                    columns: [
                        { title: 'src/lib.rs', boxes: [{ name: 'pub mod models', value: '', kind: 'owner' }] },
                        {
                            title: 'src/models/mod.rs',
                            boxes: [
                                { name: 'mod task', value: 'private', kind: 'plain' },
                                { name: 'pub use task::Task', value: '', kind: 'loan' },
                            ],
                        },
                        { title: 'src/models/task.rs', boxes: [] },
                    ],
                },
                {
                    code: '// src/models/task.rs\npub struct Task { pub id: i64, … }',
                    note: 'The struct and its fields are `pub`, so code that reaches it may use them. A field without `pub` could only be read inside `task.rs`.',
                    columns: [
                        { title: 'src/lib.rs', boxes: [{ name: 'pub mod models', value: '', kind: 'owner' }] },
                        {
                            title: 'src/models/mod.rs',
                            boxes: [{ name: 'pub use task::Task', value: '', kind: 'loan' }],
                        },
                        { title: 'src/models/task.rs', boxes: [{ name: 'pub struct Task', value: '', kind: 'owner' }] },
                    ],
                },
            ],
        },
        parts: [
            {
                title: 'Reading a `use` line',
                text: [
                    '`crate::` starts at this crate’s root, `super::` is the parent module, `self::` is this one. A path without those starts from a crate name (`laravel::…`, `serde::…`) or something already in scope.',
                    'Braces import several names; `*` imports everything public (preludes use it).',
                ],
                code: `use crate::models::{Project, Task};   // two names from our models
use laravel::prelude::*;               // everything the framework suggests
use super::helpers::slug;              // from the parent module`,
            },
            {
                title: 'Privacy, from small to large',
                text: [
                    'No keyword: this module and its children. `pub(super)`: the parent too. `pub(crate)`: the whole crate. `pub`: anyone who depends on the crate.',
                    'A private field means only the module can build or change the struct, so it can keep its rules (a constructor that validates).',
                ],
                code: `pub struct Email(String);          // the field is private

impl Email {
    pub fn parse(text: &str) -> Option<Self> {
        text.contains('@').then(|| Self(text.to_owned()))
    }
}`,
            },
            {
                title: 'Cargo is Composer, plus the build',
                text: [
                    '`[dependencies]` lists crates and versions (`"0.1"` means `^0.1`). `features = [...]` turns on optional parts of a crate, like this app’s `"database-sqlite"`.',
                    '`cargo check` type-checks fast without building. `cargo clippy` adds lints, `cargo fmt` formats, `cargo test` builds and runs tests. `edition = "2024"` picks the language edition; crates on different editions still work together.',
                ],
                code: `[dependencies]
laravel-rust = { version = "0.1", features = ["database-sqlite", "redis"] }
serde = { version = "1", features = ["derive"] }`,
            },
        ],
        broken: {
            code: `mod billing {
    fn total() -> i64 { 42 }
}

println!("{}", billing::total());`,
            error: `error[E0603]: function \`total\` is private
  |     println!("{}", billing::total());
  |                             ^^^^^ private function
note: the function \`total\` is defined here
  |     fn total() -> i64 { 42 }`,
            meaning:
                'Everything in a module is private unless it says `pub`. `main` is outside `billing`, so it can’t call `total`.',
        },
        fixes: [
            {
                title: 'Make it public',
                code: 'mod billing {\n    pub fn total() -> i64 { 42 }\n}',
                when: 'Other modules should use it.',
            },
            {
                title: 'Public to this crate only',
                code: 'pub(crate) fn total() -> i64 { 42 }',
                when: 'The whole app may use it, but it isn’t part of a library’s public API.',
            },
        ],
        app: [
            {
                path: 'src/lib.rs',
                anchor: 'pub mod actions;',
                lines: 21,
                note: 'The root of the module tree. `mod app;` and `mod console;` are private: only this crate uses them.',
            },
            {
                path: 'src/models/mod.rs',
                anchor: 'mod activity;',
                lines: 19,
                note: 'Private file modules, then `pub use` so the rest of the app writes `models::Task`, not `models::task::Task`.',
            },
            {
                path: 'Cargo.toml',
                anchor: '[dependencies]',
                lines: 10,
                note: 'The app’s dependencies. `features` turns on the parts of `laravel-rust` it uses.',
            },
        ],
        recall: [
            {
                question: 'You add `src/models/invoice.rs`. Why doesn’t `models::Invoice` exist yet?',
                answer: 'No autoloader: `src/models/mod.rs` must say `mod invoice;` (and `pub use invoice::Invoice;` for the short path).',
            },
            {
                question: 'What’s the difference between `pub` and `pub(crate)`?',
                answer: '`pub` can be used by other crates that depend on this one; `pub(crate)` only inside this crate.',
            },
            {
                question: 'Which file is `composer.lock`, and should it be committed for an app?',
                answer: '`Cargo.lock`, and yes: it pins the exact versions everyone builds with.',
            },
        ],
        practice: [
            'Sum through a private helper',
            'Reach the parent’s items with `super::`',
            'Keep a field private behind a constructor',
            'Fix: private items and a missing `pub use`',
        ],
        change: {
            title: 'Follow a name to its file',
            steps: [
                'Open `src/http/handlers/project_tasks.rs` and pick `ProjectArchived` from its `use` lines.',
                'Follow the path: `crate::support` → `src/support/mod.rs` (`pub use errors::ProjectArchived;`) → `src/support/errors.rs`.',
                'Remove `pub` from the struct, run `cargo check`, and read the E0603 message. Put it back.',
            ],
            path: 'src/support/mod.rs',
        },
        concepts: ['module'],
        book: book(
            'ch07-00-managing-growing-projects-with-packages-crates-and-modules',
            'Rust Book 7: Packages, crates and modules',
        ),
    },

    // ─── Iterators and closures ──────────────────────────────────────────────
    {
        id: 'iterators',
        title: outline.iterators,
        question: 'Is this a plan, or has it run? And does each step lend, take or copy the items?',
        intro: '`array_map` and `Array.map` build a new array at every step. A Rust iterator chain is a plan that does nothing until something asks for the items, usually `collect()`, `sum()` or a `for` loop. The closures inside follow the ownership rules too.',
        php: {
            code: `$names = collect($tasks)
    ->filter(fn ($task) => ! $task->done)
    ->map(fn ($task) => $task->title)
    ->take(3)
    ->all();   // filter ran on every task, then map on every survivor`,
            note: 'Each step makes a whole new collection, even though only three titles are wanted.',
        },
        why: [
            'Adapters (`map`, `filter`, `take`, `enumerate`, `zip`, `chain`) only describe work. Consumers (`collect`, `sum`, `count`, `find`, `any`, `for`) run it, one item at a time through the whole chain.',
            '`iter()` lends each item (`&T`), `iter_mut()` lends it to change (`&mut T`), `into_iter()` gives each item away and uses the collection up.',
            '`collect()` can build many things: a `Vec`, a `HashMap` from pairs, a `String` from chars, even `Result<Vec<_>, _>` that stops at the first error. The type you ask for decides.',
            'A closure that only reads its surroundings is `Fn`, one that changes them is `FnMut`, one that gives something away is `FnOnce`. `move` makes it own what it uses.',
        ],
        diagram: {
            caption: 'Items go through the chain one at a time',
            steps: [
                {
                    code: 'let plan = tasks.iter().filter(|t| !t.done).map(|t| &t.title).take(2);',
                    note: 'Nothing has run. `plan` is a value describing the work.',
                    columns: [
                        {
                            title: 'tasks',
                            boxes: [
                                { name: 'Docs', value: 'done', kind: 'plain' },
                                { name: 'Ship', value: 'open', kind: 'plain' },
                                { name: 'Test', value: 'open', kind: 'plain' },
                                { name: 'Demo', value: 'open', kind: 'plain' },
                            ],
                        },
                        { title: 'collected', boxes: [] },
                    ],
                },
                {
                    code: 'let titles: Vec<&String> = plan.collect();',
                    note: '`collect` pulls: Docs fails the filter, Ship passes and is mapped and taken.',
                    columns: [
                        {
                            title: 'tasks',
                            boxes: [
                                { name: 'Docs', value: 'skipped', kind: 'gone' },
                                { name: 'Ship', value: 'lent', kind: 'loan' },
                                { name: 'Test', value: 'open', kind: 'plain' },
                                { name: 'Demo', value: 'open', kind: 'plain' },
                            ],
                        },
                        { title: 'collected', boxes: [{ name: '&Ship', value: '', kind: 'loan' }] },
                    ],
                },
                {
                    code: '// take(2) is full',
                    note: 'Test is taken too, and then `take(2)` stops. Demo is never looked at.',
                    columns: [
                        {
                            title: 'tasks',
                            boxes: [
                                { name: 'Docs', value: 'skipped', kind: 'gone' },
                                { name: 'Ship', value: 'lent', kind: 'loan' },
                                { name: 'Test', value: 'lent', kind: 'loan' },
                                { name: 'Demo', value: 'never read', kind: 'plain' },
                            ],
                        },
                        {
                            title: 'collected',
                            boxes: [
                                { name: '&Ship', value: '', kind: 'loan' },
                                { name: '&Test', value: '', kind: 'loan' },
                            ],
                        },
                    ],
                },
            ],
        },
        parts: [
            {
                title: 'Lend, change, or take',
                text: [
                    'Read the first call of a chain: it tells you what the closures receive.',
                    'A `for` loop calls `into_iter()` for you: `for task in tasks` takes them, `for task in &tasks` lends them.',
                ],
                code: `let titles: Vec<&str> = tasks.iter().map(|t| t.title.as_str()).collect(); // tasks still usable
for task in tasks.iter_mut() { task.done = true; }                     // changed in place
let owned: Vec<String> = tasks.into_iter().map(|t| t.title).collect(); // tasks used up`,
            },
            {
                title: 'collect decides what it builds',
                text: [
                    'Say the type on the variable or with the turbofish. `_` lets Rust fill in the item type.',
                    'Collecting into `Result<Vec<_>, E>` stops at the first `Err`, like a loop with `?`.',
                ],
                code: `let ids: Vec<i64> = rows.iter().map(|r| r.id).collect();
let by_id: HashMap<i64, &Task> = tasks.iter().map(|t| (t.id, t)).collect();
let numbers: Result<Vec<i64>, _> = lines.iter().map(|l| l.parse::<i64>()).collect();`,
            },
            {
                title: 'Fn, FnMut, FnOnce',
                text: [
                    'You rarely write these, but you’ll see them in signatures: `impl Fn(&Task) -> bool` asks for a closure that only reads.',
                    'A closure that changes a counter outside it is `FnMut`; that’s why `daily_throughput` keeps `running_total` in a `let mut`.',
                ],
                code: `let mut seen = 0;
let mut count = |task: &Task| { seen += 1; task.done };   // FnMut: changes seen
let done = tasks.iter().filter(|t| count(t)).count();`,
            },
        ],
        broken: {
            code: `let ids = vec![1, 2, 3].into_iter().map(|id| id * 10).collect();
println!("{ids:?}");`,
            error: `error[E0283]: type annotations needed
  |     let ids = vec![1, 2, 3].into_iter().map(|id| id * 10).collect();
  |         ^^^                                               ------- type must be known at this point
  = note: the type must implement \`FromIterator<i32>\`
help: consider giving \`ids\` an explicit type
  |     let ids: Vec<_> = vec![1, 2, 3].into_iter().map(|id| id * 10).collect();
  |            ++++++++`,
            meaning: '`collect` can build many kinds of collection, and nothing here says which one.',
        },
        fixes: [
            { title: 'Type on the variable', code: 'let ids: Vec<i32> = …collect();', when: 'Usually the clearest.' },
            {
                title: 'Turbofish',
                code: 'let ids = ….collect::<Vec<_>>();',
                when: 'In the middle of a longer expression, or to chain more calls after it.',
            },
        ],
        app: [
            {
                path: 'src/reports.rs',
                anchor: 'pub async fn daily_throughput(',
                note: 'A range, two `map`s, a `match` inside a closure, and an `FnMut` closure changing `running_total`.',
            },
            {
                path: 'src/models/task.rs',
                anchor: 'pub async fn reviewers(&self, project: &Project)',
                note: '`into_iter()` takes the members, `filter` lends each one, `map` moves the model out, `collect` builds the `Vec`.',
            },
            {
                path: 'src/http/handlers/dashboard.rs',
                anchor: 'let count = counts.iter().find(|row| row.0 == status).map_or(0, |row| row.1);',
                lines: 1,
                note: '`find` stops at the first match; `map_or` handles “not found”.',
            },
        ],
        recall: [
            {
                question: 'A chain ends in `.map(…)` with no `collect`. What runs?',
                answer: 'Nothing. Adapters are lazy; the compiler even warns “unused `Map` that must be used”.',
            },
            {
                question: 'What do the closures in `tasks.iter().map(…)` receive, and in `tasks.into_iter().map(…)`?',
                answer: 'A loan `&Task` with `iter()`; the task itself with `into_iter()`, which uses `tasks` up.',
            },
            {
                question: 'How do you turn a list of `Result`s into one `Result` that fails at the first error?',
                answer: '`.collect::<Result<Vec<_>, _>>()`.',
            },
        ],
        practice: [
            'Chain filter, map and take',
            'Collect into a HashMap',
            'Stop at the first error with collect',
            'Count with an FnMut closure',
            'Fix: annotations and moved collections',
        ],
        change: {
            title: 'Rewrite a loop as a chain',
            steps: [
                'In `src/reports.rs`, read `daily_throughput` and say what each line of the chain receives.',
                'Change `(0..THROUGHPUT_DAYS)` to `(0..THROUGHPUT_DAYS).rev()`, run `cargo test reports`, and read which assertion fails and why.',
                'Undo it with `git restore src/reports.rs`.',
            ],
            path: 'src/reports.rs',
        },
        concepts: ['iterator', 'closure'],
        book: book('ch13-00-functional-features', 'Rust Book 13: Iterators and closures'),
    },

    // ─── Macros ──────────────────────────────────────────────────────────────
    {
        id: 'macros',
        title: outline.macros,
        question: 'Is this a function call, or code that writes code? And what would it expand to?',
        intro: 'Anything with a `!` (`format!`, `vec!`, `create!`) or a `#[…]` above an item (`#[model]`, `#[derive]`) is a macro: it generates ordinary Rust while compiling. You almost never need to write one, but this app is full of them, so you need to read them.',
        php: {
            code: `#[Route('/tasks', methods: ['POST'])]   // read by reflection, at runtime
public function store() {
    $title = sprintf('%s (%d)', $name, $count); // checked when it runs
}`,
            note: 'PHP attributes are data that the framework reads while running. A typo in a format string shows up in production.',
        },
        why: [
            'A `!` macro takes tokens a function couldn’t: a format string checked against the variables, JSON syntax, field lists with names.',
            'Attribute macros (`#[model]`, `#[laravel::test]`) and `#[derive(…)]` read the item below them and add code: trait impls, query columns, a test harness.',
            'The output is checked like code you wrote, so mistakes in a macro’s input are compile errors.',
            '`cargo expand` (a cargo plugin) prints the code after expansion when you want to see what a macro wrote.',
        ],
        diagram: {
            caption: 'What `#[derive(Debug, Clone)]` writes for you',
            steps: [
                {
                    code: '#[derive(Debug, Clone)]\nstruct Tag { name: String }',
                    note: 'You write the struct and ask for two traits.',
                    columns: [
                        { title: 'You wrote', boxes: [{ name: 'struct Tag', value: '{ name }', kind: 'owner' }] },
                        { title: 'The compiler sees', boxes: [] },
                    ],
                },
                {
                    code: 'impl Clone for Tag {\n    fn clone(&self) -> Self { Tag { name: self.name.clone() } }\n}',
                    note: 'The derive writes a `Clone` impl that clones every field.',
                    columns: [
                        { title: 'You wrote', boxes: [{ name: 'struct Tag', value: '{ name }', kind: 'owner' }] },
                        {
                            title: 'The compiler sees',
                            boxes: [{ name: 'impl Clone for Tag', value: '', kind: 'loan' }],
                        },
                    ],
                },
                {
                    code: 'impl Debug for Tag { /* prints Tag { name: "bug" } */ }',
                    note: 'And a `Debug` impl. Nothing happens at runtime that you couldn’t have written by hand.',
                    columns: [
                        { title: 'You wrote', boxes: [{ name: 'struct Tag', value: '{ name }', kind: 'owner' }] },
                        {
                            title: 'The compiler sees',
                            boxes: [
                                { name: 'impl Clone for Tag', value: '', kind: 'loan' },
                                { name: 'impl Debug for Tag', value: '', kind: 'loan' },
                            ],
                        },
                    ],
                },
            ],
        },
        parts: [
            {
                title: 'The ones you’ll read every day',
                text: [
                    '`format!`, `println!`, `write!`: text with `{name}` or `{}` holes, checked at compile time. `{:?}` uses `Debug`.',
                    '`vec![…]` builds a `Vec`; `json!({…})` builds JSON; `matches!` tests a pattern; `todo!()` and `unreachable!()` panic on purpose.',
                    'In this app: `create!`, `update!`, `props!`, `invalid!`, `route!`, `db::raw!`, `db::query!`.',
                ],
                code: `let label = format!("{} ({count})", project.name);
let page = props! { project, tasks => inertia::defer(load_tasks) };
let rows = db::query!("select * from tasks where title = {title}"); // a bound value, not text`,
            },
            {
                title: 'Attributes on items',
                text: [
                    '`#[derive(…)]` adds standard traits. `#[serde(…)]` tunes the derived JSON. `#[cfg(test)]` keeps an item only in test builds.',
                    'Framework attributes generate the boring parts: `#[model]` gives `Task::title` columns and queries; `#[validate(…)]` on fields builds the rules.',
                ],
                code: `#[model(searchable)]
pub struct Task {
    pub id: i64,
    #[search(weight = 3)]
    pub title: String,
}`,
            },
            {
                title: 'Reading macro_rules!',
                text: [
                    'A `macro_rules!` matches patterns of tokens and pastes code. `$name:expr` is “an expression called name”; `$(…),*` repeats.',
                    'You need this only to read one; the framework’s are mostly procedural macros (Rust code that writes Rust code).',
                ],
                code: `macro_rules! square {
    ($x:expr) => { $x * $x };
}
let nine = square!(3);`,
            },
        ],
        broken: {
            code: `let title = "Ship";
println!("{titel} is done");`,
            error: `error[E0425]: cannot find value \`titel\` in this scope
  |     println!("{titel} is done");
  |                ^^^^^ help: a local variable with a similar name exists: \`title\``,
            meaning:
                '`println!` reads the format string while compiling, so a misspelled name is a compile error, not a blank in the output.',
        },
        fixes: [
            { title: 'Fix the name', code: 'println!("{title} is done");', when: 'The usual fix.' },
            {
                title: 'Pass it explicitly',
                code: 'println!("{} is done", title);',
                when: 'For expressions, which can’t go inside the braces: `{}` with `task.title`.',
            },
        ],
        app: [
            {
                path: 'src/models/task.rs',
                anchor: '#[model(searchable)]',
                lines: 12,
                note: 'One attribute makes the struct a model; field attributes tune search and defaults.',
            },
            {
                path: 'src/reports.rs',
                anchor: 'let completed = db::raw!("count(case when tasks.completed_at >= {since} then 1 end)");',
                lines: 1,
                note: '`{since}` becomes a bound value: the macro keeps raw SQL safe from injection.',
            },
            {
                path: 'src/app.rs',
                anchor: '.render("Errors/ProjectArchived", props! { message => error.to_string() });',
                lines: 1,
                note: '`props!` builds the page’s props from names and values.',
            },
        ],
        recall: [
            {
                question: 'How can you tell a macro from a function call?',
                answer: 'The `!` after the name, or a `#[…]` attribute above an item.',
            },
            {
                question: 'Why is `format!("{nmae}")` a compile error and not a runtime one?',
                answer: 'The macro parses the format string while compiling and checks each name exists.',
            },
            {
                question: 'How do you see what a derive or attribute generated?',
                answer: '`cargo expand` (install with `cargo install cargo-expand`), or read the crate’s docs on docs.rs.',
            },
        ],
        practice: [
            'Format with named holes',
            'Match each derive to the line that needs it',
            'Write a repeating `macro_rules!`',
            'Fix: a misspelled name and a missing derive',
        ],
        change: {
            title: 'See a macro catch a typo',
            steps: [
                'In `src/http/handlers/dashboard.rs`, find `json!({ "status": status, "count": count })`.',
                'Rename `count` inside the `json!` to `cout`, run `cargo check`, and read the error.',
                'Undo with `git restore src/http/handlers/dashboard.rs`.',
            ],
            path: 'src/http/handlers/dashboard.rs',
        },
        concepts: ['macro', 'attribute'],
        book: book('ch20-05-macros', 'Rust Book 20.5: Macros'),
    },

    // ─── Idiomatic Rust ─────────────────────────────────────────────────────
    {
        id: 'idioms',
        title: outline.idioms,
        question: 'Could this value ever be wrong? If it could, why does the type allow it?',
        intro: 'Idiomatic Rust moves checks into types. Instead of validating an id or a status everywhere it’s used, you make a type that can only hold valid values, and the compiler carries the proof around for you.',
        php: {
            code: `function assign(int $taskId, int $userId) { … }

assign($user->id, $task->id);   // swapped: PHP can't tell
$task->status = 'dnoe';         // a typo is a valid string`,
            note: 'Two ints are the same type, and any string is a valid status, so these bugs reach the database.',
        },
        why: [
            'A newtype (`struct TaskId(i64);`) costs nothing at runtime, but a `TaskId` can’t be passed where a `UserId` is expected.',
            'An `enum` lists every valid state; data that only exists in one state lives inside that variant (`Writing { percent }`).',
            'Conversions follow a naming pattern: `From`/`Into` can’t fail, `TryFrom` can. Methods: `as_` is a cheap view, `to_` makes a new value, `into_` uses the value up, `is_` answers a yes/no.',
            'Clippy (`cargo clippy`) suggests the idiomatic form: `if let` over a one-arm `match`, `.is_empty()` over `.len() == 0`, no needless `.clone()`.',
        ],
        diagram: {
            caption: 'From a raw string to a value that can’t be wrong',
            steps: [
                {
                    code: 'let input: &str = "  ada@example.com ";',
                    note: 'Raw input from a form: any text at all.',
                    columns: [
                        { title: 'Value', boxes: [{ name: '&str', value: 'anything', kind: 'plain' }] },
                        { title: 'What the type proves', boxes: [] },
                    ],
                },
                {
                    code: 'let email = Email::try_from(input)?;',
                    note: '`TryFrom` checks it once. A bad address returns an error here, at the edge.',
                    columns: [
                        { title: 'Value', boxes: [{ name: 'Email', value: 'ada@example.com', kind: 'owner' }] },
                        {
                            title: 'What the type proves',
                            boxes: [{ name: 'contains @, trimmed', value: '', kind: 'loan' }],
                        },
                    ],
                },
                {
                    code: 'send_welcome(&email);',
                    note: '`fn send_welcome(to: &Email)` never checks again: it can’t be given an unchecked string.',
                    columns: [
                        { title: 'Value', boxes: [{ name: 'Email', value: 'ada@example.com', kind: 'owner' }] },
                        {
                            title: 'What the type proves',
                            boxes: [{ name: 'checked once, trusted everywhere', value: '', kind: 'loan' }],
                        },
                    ],
                },
            ],
        },
        parts: [
            {
                title: 'Newtypes',
                text: [
                    'A tuple struct with one field. Add `#[derive(Clone, Copy, PartialEq, Debug)]` and it behaves like the inner value, but stays its own type.',
                    'The framework uses the same idea: `Valid<NewTask>` and `Authenticated<User>` are wrappers that prove something happened.',
                ],
                code: `struct TaskId(i64);
struct UserId(i64);

fn assign(task: TaskId, user: UserId) { … }
assign(TaskId(4), UserId(7));   // swapping them doesn't compile`,
            },
            {
                title: 'From, Into and TryFrom',
                text: [
                    'Implement `From<A> for B` and you get `a.into()` for free. `?` uses `From` to convert errors.',
                    'Use `TryFrom` when the conversion can fail: `u8::try_from(300)` is an `Err`.',
                ],
                code: `impl TryFrom<&str> for Email {
    type Error = &'static str;
    fn try_from(text: &str) -> Result<Self, Self::Error> {
        let text = text.trim();
        if text.contains('@') { Ok(Email(text.to_owned())) } else { Err("not an email") }
    }
}`,
            },
            {
                title: 'Builders and Default',
                text: [
                    'Rust has no named or default arguments. Large configs use `Default` plus struct update, or a builder whose methods return `Self`.',
                    '`Address::new(&email).with_name(&name)` in this app is a builder.',
                ],
                code: `let config = Config { retries: 5, ..Default::default() };
let address = Address::new(&user.email).with_name(&user.name);`,
            },
        ],
        broken: {
            code: `struct UserId(i64);
struct ProjectId(i64);

fn load_project(id: ProjectId) -> i64 { id.0 }

let user = UserId(7);
println!("{}", load_project(user));`,
            error: `error[E0308]: mismatched types
  |     println!("{}", load_project(user));
  |                    ------------ ^^^^ expected \`ProjectId\`, found \`UserId\`
  |                    |
  |                    arguments to this function are incorrect`,
            meaning: 'Both wrap an `i64`, but they’re different types. This is the bug the newtype exists to catch.',
        },
        fixes: [
            {
                title: 'Pass the right id',
                code: 'load_project(ProjectId(3))',
                when: 'Almost always: the compiler found a real mix-up.',
            },
            {
                title: 'Convert on purpose',
                code: 'impl From<UserId> for ProjectId { … }   // only if it really makes sense',
                when: 'Rarely. A conversion should be a real rule of your domain, not a way to silence the error.',
            },
        ],
        app: [
            {
                path: 'src/actions/export_progress.rs',
                anchor: 'pub enum ExportProgress {',
                note: '`percent` exists only while writing. There’s no way to have “Done at 40%”.',
            },
            {
                path: 'src/models/user.rs',
                anchor: 'impl From<&User> for Address {',
                note: 'A `From` impl; `self.into()` below uses it.',
            },
            {
                path: 'src/models/user.rs',
                anchor: 'impl Default for Preferences {',
                note: 'What new preferences look like, used by `unwrap_or_default()`.',
            },
        ],
        recall: [
            {
                question: 'What does a newtype cost at runtime?',
                answer: 'Nothing: `struct TaskId(i64)` is stored exactly like an `i64`.',
            },
            {
                question: 'When do you implement `TryFrom` instead of `From`?',
                answer: 'When the conversion can fail. `From` must always succeed.',
            },
            {
                question: 'What do the prefixes `as_`, `to_` and `into_` tell you?',
                answer: '`as_`: a cheap view (`as_str`). `to_`: a new value, may allocate (`to_string`). `into_`: uses the value up (`into_iter`).',
            },
        ],
        practice: [
            'A newtype for each id',
            'Validate once with TryFrom',
            'States with data in an enum',
            'Fix: a swapped id and a missing conversion',
        ],
        change: {
            title: 'Make a state impossible',
            steps: [
                'Read `ExportProgress` in `src/actions/export_progress.rs` and list which states carry data.',
                'Try writing `ExportProgress::Done { percent: 40 }` in a test and read the compiler’s answer.',
                'Find where `Writing { percent }` is built and where it’s read with `match`.',
            ],
            path: 'src/actions/export_progress.rs',
        },
        concepts: [],
        book: book('ch18-03-oo-design-patterns', 'Rust Book 18.3: Design patterns with types'),
    },

    // ─── Testing ────────────────────────────────────────────────────────────
    {
        id: 'testing',
        title: outline.testing,
        question: 'What does this test prove, and what would make it fail?',
        intro: 'Tests are ordinary functions marked `#[test]`. `cargo test` finds them, runs them in parallel, and reports failures with the values that didn’t match. Feature tests in this app use `#[laravel::test]`, which gives each test a fresh app and database.',
        php: {
            code: `class TaskTest extends TestCase {
    use RefreshDatabase;

    public function test_it_completes(): void {
        $task = Task::factory()->create();
        $this->assertTrue($task->complete()->isDone());
    }
}`,
            note: 'A class per file, methods named `test_…`, and assertions on `$this`.',
        },
        why: [
            'Unit tests live next to the code in a `#[cfg(test)] mod tests { … }`, so they can test private functions. Integration tests live in `tests/` and only see the public API.',
            '`assert!`, `assert_eq!` and `assert_ne!` are macros; on failure they print both values, which needs `Debug`.',
            'A test fails if it panics, or if it returns `Err` when it returns a `Result`. That’s why app tests end with `Ok(())` and use `?`.',
            'Tests run in parallel threads by default. `cargo test name` runs only tests whose names contain `name`.',
        ],
        diagram: {
            caption: 'What `cargo test` does',
            steps: [
                {
                    code: 'cargo test',
                    note: 'Builds a test binary per integration file in `tests/`, plus one for the library with every `#[cfg(test)]` module.',
                    columns: [
                        {
                            title: 'Binaries',
                            boxes: [
                                { name: 'lib tests', value: '#[cfg(test)]', kind: 'plain' },
                                { name: 'tests/projects.rs', value: '', kind: 'plain' },
                                { name: 'tests/tasks.rs', value: '', kind: 'plain' },
                            ],
                        },
                        { title: 'Results', boxes: [] },
                    ],
                },
                {
                    code: '#[laravel::test]\nasync fn creating_a_project_makes_you_its_owner(app: Application)',
                    note: 'Each test runs on its own thread, with its own app and database.',
                    columns: [
                        {
                            title: 'Binaries',
                            boxes: [{ name: 'tests/projects.rs', value: 'running', kind: 'owner' }],
                        },
                        { title: 'Results', boxes: [{ name: 'test …owner', value: 'ok', kind: 'owner' }] },
                    ],
                },
                {
                    code: 'assert_eq!(left, right)',
                    note: 'A failing assertion panics with both values; that test fails and the others keep going.',
                    columns: [
                        {
                            title: 'Binaries',
                            boxes: [{ name: 'tests/tasks.rs', value: 'running', kind: 'owner' }],
                        },
                        {
                            title: 'Results',
                            boxes: [
                                { name: 'test …owner', value: 'ok', kind: 'owner' },
                                { name: 'test …filters', value: 'FAILED: left 2, right 1', kind: 'gone' },
                            ],
                        },
                    ],
                },
            ],
        },
        parts: [
            {
                title: 'A unit test next to the code',
                text: [
                    '`#[cfg(test)]` compiles the module only for `cargo test`. `use super::*;` brings in the file’s items, private ones too.',
                ],
                code: `fn slug(name: &str) -> String { name.to_lowercase().replace(' ', "-") }

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn spaces_become_dashes() {
        assert_eq!(slug("Big Launch"), "big-launch");
    }
}`,
            },
            {
                title: 'Table tests: an array of cases',
                text: [
                    'No data providers needed: loop over an array of tuples. Add a message to the assert so a failure says which case.',
                ],
                code: `for (input, expected) in [("8", Some(8)), ("", None), ("x", None)] {
    assert_eq!(input.parse::<i64>().ok(), expected, "input {input:?}");
}`,
            },
            {
                title: 'Feature tests in this app',
                text: [
                    'Describe the request, then `.await` it, then assert on the response. Factories and fakes work like Laravel’s.',
                ],
                code: `app.post("/projects")
    .acting_as(&user)
    .form([("name", "Rocket")])
    .await
    .assert_redirect();`,
            },
        ],
        broken: {
            code: `#[derive(PartialEq)]
struct Money(i64);

assert_eq!(Money(100), Money(100));`,
            error: `error[E0277]: \`Money\` doesn't implement \`Debug\`
  |     assert_eq!(Money(100), Money(100));
  |     ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^ \`Money\` cannot be formatted using \`{:?}\`
help: consider annotating \`Money\` with \`#[derive(Debug)]\``,
            meaning: '`assert_eq!` prints both sides when they differ, so the type must be printable with `Debug`.',
        },
        fixes: [
            { title: 'Derive Debug', code: '#[derive(Debug, PartialEq)]\nstruct Money(i64);', when: 'The usual fix.' },
            {
                title: 'Compare inner values',
                code: 'assert_eq!(a.0, b.0);',
                when: 'When you can’t change the type.',
            },
        ],
        app: [
            {
                path: 'tests/projects.rs',
                anchor: 'async fn creating_a_project_makes_you_its_owner(app: Application)',
                note: 'Arrange with a factory, act with a request, assert on the response and the database.',
            },
            {
                path: 'tests/tasks.rs',
                anchor: 'for (query, count) in [',
                lines: 13,
                note: 'A table test: five search queries and the number of tasks each should find.',
            },
            {
                path: 'tests/jobs.rs',
                anchor: 'async fn due_reminders_batch_one_job_per_assignee(app: Application)',
                note: 'A job run directly, with the queue faked to inspect what it dispatched.',
            },
        ],
        recall: [
            {
                question: 'Where do unit tests live, and why can they test private functions?',
                answer: 'In a `#[cfg(test)] mod tests` inside the same file; child modules can see their parent’s private items.',
            },
            {
                question: 'Name two ways a test fails.',
                answer: 'It panics (a failed assert, an `unwrap` on `None`), or it returns `Err` from a test that returns `Result`.',
            },
            {
                question: 'How do you run only the tests about archives?',
                answer: '`cargo test archive`: the filter matches test names.',
            },
        ],
        practice: [
            'Fill in a table test',
            'Use `?` in a test that returns `Result`',
            'Assert on errors without `unwrap`',
            'Fix: `Debug` for `assert_eq!`, and a test that returns `Result`',
        ],
        change: {
            title: 'Add a table test case',
            steps: [
                'Open `tests/tasks.rs` and find the `for (query, count) in [` table.',
                'Add `("q=write&scope=all&priority=low", 2)`, run `cargo test tasks`, and read the failure message.',
                'Work out from the factory why the count is what it is, fix the expectation, then `git restore tests/tasks.rs`.',
            ],
            path: 'tests/tasks.rs',
        },
        concepts: [],
        book: book('ch11-00-testing', 'Rust Book 11: Writing tests'),
    },

    // ─── Reading an unfamiliar codebase ─────────────────────────────────────
    {
        id: 'reading',
        title: outline.reading,
        question: 'What are the types here, and which function is the way in?',
        intro: 'You’ll soon open Rust code nobody explained to you: a crate on crates.io, the framework itself, a new service at work. Read it the way the compiler does: from `Cargo.toml` to the crate root, types before functions, signatures before bodies.',
        php: {
            code: `// A new Laravel app: where do you start?
composer.json        // what it depends on
routes/web.php       // what it does
app/Models/          // what it stores`,
            note: 'You start from the conventions. Rust code has fewer conventions, but the types tell you more.',
        },
        why: [
            '`Cargo.toml` says what it depends on and whether it’s a library (`src/lib.rs`) or a program (`src/main.rs`). Both files are the top of the module tree.',
            'Types first: the structs and enums show what the code is about. A signature tells you what a function needs, what it changes (`&mut`) and how it fails (`Result`) before you read the body.',
            'docs.rs has the generated documentation for every published crate, with a search and links to the source. `cargo doc --open` builds the same for your project and its dependencies.',
            'rust-analyzer in the editor gives go-to-definition through macros and traits, inlay hints that show inferred types, and “find all references”.',
        ],
        diagram: {
            caption: 'A reading route through this app',
            steps: [
                {
                    code: '[package] name = "laravel-rust"\n[lib] name = "app"',
                    note: '`Cargo.toml`: a library called `app`, plus a binary. Dependencies: the framework, serde, sha2…',
                    columns: [
                        { title: 'Read so far', boxes: [{ name: 'Cargo.toml', value: 'what it uses', kind: 'owner' }] },
                        { title: 'Next', boxes: [{ name: 'src/main.rs', value: '', kind: 'plain' }] },
                    ],
                },
                {
                    code: 'fn main() -> ExitCode {\n    app::configure().run()\n}',
                    note: '`main.rs` hands over to the library at once. The real entry is `configure` in `src/app.rs`.',
                    columns: [
                        {
                            title: 'Read so far',
                            boxes: [
                                { name: 'Cargo.toml', value: '', kind: 'owner' },
                                { name: 'src/main.rs', value: 'calls configure', kind: 'owner' },
                            ],
                        },
                        { title: 'Next', boxes: [{ name: 'src/app.rs', value: '', kind: 'plain' }] },
                    ],
                },
                {
                    code: 'pub mod models;\npub mod routes;\n…',
                    note: '`lib.rs` is the table of contents. Read `models` (the types) before `http` (what uses them).',
                    columns: [
                        {
                            title: 'Read so far',
                            boxes: [
                                { name: 'Cargo.toml', value: '', kind: 'owner' },
                                { name: 'src/main.rs', value: '', kind: 'owner' },
                                { name: 'src/lib.rs', value: 'the module tree', kind: 'owner' },
                            ],
                        },
                        {
                            title: 'Next',
                            boxes: [
                                { name: 'src/models/', value: 'types', kind: 'plain' },
                                { name: 'src/routes/', value: 'ways in', kind: 'plain' },
                            ],
                        },
                    ],
                },
            ],
        },
        parts: [
            {
                title: 'Read a signature before the body',
                text: [
                    'Ask four questions: what does it take (owned or borrowed?), what may it change (`&mut`, `mut`), how can it fail (`Result`, `Option`), and does it wait (`async`)?',
                ],
                code: `pub async fn complete(mut task: Task, actor: &User) -> laravel::Result<Task>
// takes the task, only looks at the actor, may fail, waits, returns the new task`,
            },
            {
                title: 'Follow a name you don’t know',
                text: [
                    'Look at the `use` lines first. A name from `laravel::` lives in the framework; `crate::` in this app; anything else in a dependency listed in `Cargo.toml`.',
                    'A method you can’t find on the type often comes from a trait. The trait has to be in scope, so check the `use` lines and the prelude.',
                ],
                code: `use laravel::prelude::*;            // traits like Model and Queueable come from here
use crate::models::{Task, User};    // this app
use serde::Serialize;               // a dependency`,
            },
            {
                title: 'Tools',
                text: [
                    '`cargo doc --open`: your project’s docs, dependencies included. docs.rs: any published crate, searchable with `s`.',
                    '`cargo tree` lists the dependency tree; `cargo expand` shows macro output; `grep -rn "fn name"` still works.',
                ],
                code: `cargo doc --open
cargo tree --depth 1
grep -rn "pub fn find_or_fail" ~/.cargo/registry/src/*/laravel-rust*`,
            },
        ],
        broken: {
            code: `let started = Instant::now();
println!("{:?}", started.elapsed());`,
            error: `error[E0433]: failed to resolve: use of undeclared type \`Instant\`
  |     let started = Instant::now();
  |                   ^^^^^^^ use of undeclared type \`Instant\`
help: consider importing this struct
  |     use std::time::Instant;`,
            meaning:
                'Nothing is in scope by itself apart from the prelude. The type exists in `std::time`, but this file didn’t `use` it.',
        },
        fixes: [
            {
                title: 'Import it',
                code: 'use std::time::Instant;',
                when: 'The usual fix; the compiler suggests the path.',
            },
            {
                title: 'Write the full path',
                code: 'let started = std::time::Instant::now();',
                when: 'For a one-off use.',
            },
        ],
        app: [
            {
                path: 'Cargo.toml',
                anchor: '[package]',
                lines: 11,
                note: 'Start here: the package, the library name `app`, and the edition.',
            },
            {
                path: 'src/main.rs',
                anchor: 'fn main() -> ExitCode {',
                note: 'The program’s entry hands over to the library at once.',
            },
            {
                path: 'src/app.rs',
                anchor: 'pub fn configure() -> ApplicationBuilder {',
                note: 'The real way in: every part of the app is registered here.',
            },
        ],
        recall: [
            {
                question: 'Which two files can be the root of a crate’s module tree?',
                answer: '`src/lib.rs` for a library, `src/main.rs` for a program. This app has both.',
            },
            {
                question: 'A method isn’t defined on the type. Where else can it come from?',
                answer: 'A trait implemented for that type, which must be in scope (often through a prelude).',
            },
            {
                question: 'Where do you read the documentation of a dependency?',
                answer: 'docs.rs, or `cargo doc --open` locally.',
            },
        ],
        practice: [
            'Read a signature: four questions',
            'Find where a name comes from',
            'Use a trait method by importing the trait',
            'Fix: names that aren’t in scope',
        ],
        change: {
            title: 'Read the framework itself',
            steps: [
                'Run `cargo doc --open` and search for `find_or_fail`.',
                'Open its source from the docs, read the signature with the four questions, then the body.',
                'Do the same for `inertia::defer` and write down what it returns.',
            ],
            path: 'src/app.rs',
        },
        concepts: [],
        book: book('ch14-02-publishing-to-crates-io', 'Rust Book 14.2: Documentation comments and docs.rs'),
    },
];
