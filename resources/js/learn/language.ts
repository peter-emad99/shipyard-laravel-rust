import type { CodeRef } from './source';

/**
 * The language knowledge needed to read and check this app. The page only depends on these types,
 * so a port to another language replaces the content and keeps the page.
 */
export interface Concept {
    id: string;
    title: string;
    /** One sentence to remember. */
    idea: string;
    explain: string[];
    /** The closest thing in PHP, or why there isn't one. */
    php: string;
    example: string;
    /** What to look for when an AI wrote this code. */
    check: string[];
    ref: CodeRef;
}

export interface Chapter {
    id: string;
    title: string;
    summary: string;
    concepts: Concept[];
}

export const language = {
    name: 'Rust',
    code: 'rust',
    book: { label: 'The Rust Book', href: 'https://doc.rust-lang.org/book/' },
    intro: 'Enough Rust to read this app and judge code an AI wrote. You won’t need to memorise syntax: learn what each piece means, what the compiler already checks, and what it can’t check for you.',
};

export const mindset: { title: string; text: string }[] = [
    {
        title: 'Data and behaviour are separate',
        text: 'A `struct` holds data, an `impl` block adds functions to it, and a `trait` is a contract types can share. There are no classes and no inheritance: you combine small pieces.',
    },
    {
        title: 'Nothing is null, nothing is thrown',
        text: 'A missing value is `Option`. A failure is `Result`. Both are ordinary values in the function’s signature, so you can see every function that may fail.',
    },
    {
        title: 'Every value has one owner',
        text: 'Memory is freed when the owner goes out of scope. There is no garbage collector, and the compiler proves that nobody uses a value after it’s gone.',
    },
    {
        title: 'One program keeps running',
        text: 'PHP starts fresh on every request. This app starts once and serves many requests at the same time, so anything stored globally is shared by all users.',
    },
    {
        title: 'Read-only unless it says `mut`',
        text: 'A variable can’t change unless it’s declared `let mut`. When you see `mut`, look for where it changes.',
    },
    {
        title: 'Much of the code is generated',
        text: 'Attributes and macros write Rust while the app compiles. `#[model]` on a short struct creates its queries, relationships and JSON output.',
    },
];

export const compilerChecks = [
    'Types match, everywhere a value goes',
    'A missing value was handled before it was used',
    'Every case of an enum was handled in a `match`',
    'No value is used after it was moved or freed',
    'Two threads can’t change the same data unprotected',
    'Model columns used in typed queries exist on the struct',
];

export const yourChecks = [
    'Who is allowed to do this? Is there a policy check?',
    'Are the validation rules right for the business?',
    'Does a query run inside a loop?',
    'Should these writes be in one transaction?',
    'Does the JSON leak a private field?',
    'Does a retried job do its work twice?',
];

export const chapters: Chapter[] = [
    {
        id: 'data',
        title: 'Describing data',
        summary: 'Start reading any file at its types. They tell you what the code can and can’t hold.',
        concepts: [
            {
                id: 'struct',
                title: 'Structs',
                idea: 'A struct is a named group of typed fields.',
                explain: [
                    '`pub` makes a struct or a field visible to other modules. Without it, only this module and the modules inside it can see it.',
                    'You build one by filling every field: `Tag { name, color }`. There’s no hidden constructor.',
                    '`..Default::default()` or `..&input` means “take the remaining fields from here”.',
                ],
                php: 'Like a class with only typed properties.',
                example: `pub struct Tag {
    pub name: String,
    color: String,   // private: other modules can't touch it
}

let tag = Tag { name: "bug".to_string(), color: "red".to_string() };`,
                check: [
                    'Is a secret field `pub` and serialized? Look for `#[serde(skip)]`.',
                    'Is an ID just an `i64`? The compiler won’t notice a user ID passed as a task ID.',
                ],
                ref: { path: 'src/models/task.rs', anchor: 'pub struct Task {', note: 'A model is a struct.' },
            },
            {
                id: 'enum',
                title: 'Enums and match',
                idea: 'An enum is one of a fixed list. `match` has to handle the whole list.',
                explain: [
                    'Unlike PHP’s, a variant can carry its own data: `Card(String)`.',
                    '`match` returns a value, and the compiler refuses a missing case.',
                    '`_` means “anything else”. It also silences that safety check for future variants.',
                ],
                php: 'Like a backed enum with `match`, but each case can hold different data.',
                example: `enum Payment {
    Cash,
    Card(String),
}

let label = match payment {
    Payment::Cash => "cash".to_string(),
    Payment::Card(last4) => format!("card {last4}"),
};`,
                check: [
                    'Does a `_` arm hide a case that deserves its own decision, especially in a policy?',
                    'Is a plain `String` used where a few fixed values are allowed?',
                ],
                ref: {
                    path: 'src/models/task.rs',
                    anchor: 'pub async fn update(user: &User, task: &Task)',
                    note: 'Every role, and “not a member”, gets an explicit answer.',
                },
            },
            {
                id: 'option',
                title: 'Option',
                idea: 'A value that may be missing is `Option<T>`: either `Some(value)` or `None`.',
                explain: [
                    'You can’t use the inside until you deal with `None`.',
                    '`if let Some(x) = …` runs only when there’s a value. `let Some(x) = … else { return }` leaves early when there isn’t.',
                    '`unwrap_or_default()` gives a fallback. `map` changes the inside. `is_some()` only asks.',
                ],
                php: 'Like `?User`, except forgetting the null check doesn’t compile.',
                example: `let Some(assignee) = task.assignee_id else {
    return Ok(()); // nobody to notify
};

notify(assignee).await?; // here it's a plain i64`,
                check: [
                    '`.unwrap()` and `.expect()` panic when the value is missing. In a handler, prefer `?`, a fallback, or an early return.',
                    'Does a fallback hide a real problem, such as an empty string saved as a name?',
                ],
                ref: {
                    path: 'src/workflows/review_task.rs',
                    anchor: 'let Some(assignee_id) = task.assignee_id else {',
                    lines: 4,
                    note: 'No assignee: stop here.',
                },
            },
            {
                id: 'generics',
                title: 'Generics',
                idea: 'Angle brackets are a blank to fill in with a type.',
                explain: [
                    '`Vec<Task>` is a list of tasks. `Result<Option<Task>>` may fail, and may also find nothing. Read from the outside in.',
                    '`T: Serialize` means “any type that can become JSON”. That limit is called a *bound*.',
                    '`::<Task>` after a function name picks the type by hand. `_` inside brackets asks the compiler to work it out.',
                ],
                php: 'PHP only has this in doc comments (`@return array<Task>`). Here it’s enforced.',
                example: `fn first<T>(items: Vec<T>) -> Option<T> {
    items.into_iter().next()
}

let total = "42".parse::<i64>()?; // pick the type by hand`,
                check: ['Is a generic used only once? A plain type is easier to read.'],
                ref: {
                    path: 'src/listeners/mod.rs',
                    anchor: 'pub async fn record_task_created',
                    note: '`Event<Created<Task>>`: an event, about a creation, of a task.',
                },
            },
            {
                id: 'text',
                title: 'Text and lists',
                idea: '`String` and `Vec<T>` own their content. `&str` and `&[T]` only look at someone else’s.',
                explain: [
                    'Literals such as `"Done"` are `&str`. `.to_string()`, `.into()` and `format!` make an owned `String`.',
                    'Function arguments usually take `&str`. Struct fields usually hold `String`.',
                    'Numbers have a size: `i64` is a signed 64-bit integer, `u64` can’t be negative, `usize` counts and indexes.',
                ],
                php: 'PHP has one `string` type and copies it for you when needed.',
                example: `fn shout(text: &str) -> String {
    format!("{}!", text.to_uppercase())
}

let name = String::from("Ship it");
shout(&name); // lend it; name is still ours`,
                check: ['`as` converts numbers without an error, even if they don’t fit. Prefer `try_into()`.'],
                ref: { path: 'src/http/handlers/dashboard.rs', anchor: 'pub fn stats_key(user_id: i64) -> String' },
            },
        ],
    },
    {
        id: 'ownership',
        title: 'Ownership',
        summary:
            'The one idea that’s really new. `&` is the symbol to watch: it tells you who keeps a value and who only borrows it.',
        concepts: [
            {
                id: 'move',
                title: 'Moving',
                idea: 'Passing a value without `&` gives it away.',
                explain: [
                    'After a move, the old variable can’t be used. The compiler says “use of moved value”.',
                    'Small values such as numbers and simple enums are `Copy`: they’re copied, so nothing is lost.',
                    'A function that takes `self` or `task: Task` consumes it. The caller can’t use an outdated copy afterwards.',
                ],
                php: 'PHP shares objects and counts references. Rust decides the single owner while compiling.',
                example: `let task = find().await?;
archive(task).await?;  // task moves into archive
task.title;            // error: use of moved value`,
                check: ['Does a function take ownership of something it only reads? `&Task` would be enough.'],
                ref: {
                    path: 'src/actions/tasks.rs',
                    anchor: 'pub async fn complete(mut task: Task',
                    note: 'Takes the task, returns the updated one.',
                },
            },
            {
                id: 'borrow',
                title: 'Borrowing',
                idea: '`&` lends a value to read. `&mut` lends it to change.',
                explain: [
                    'Many readers may borrow at once, or one writer. Never both.',
                    'So code that holds a `&Project` knows nobody is changing it underneath.',
                ],
                php: 'Not like PHP’s `&$x`: a Rust `&` can’t change the value.',
                example: `fn title(task: &Task) -> &str { &task.title }      // reads
fn rename(task: &mut Task) { task.title.clear() }  // changes

rename(&mut task); // the caller has to agree: you can see it here`,
                check: ['Every `&mut` argument is a side effect. Does the function’s name say so?'],
                ref: {
                    path: 'src/models/project.rs',
                    anchor: 'async fn creating(project: &mut Draft<Self>)',
                    note: 'The hook may change the draft before it’s saved.',
                },
            },
            {
                id: 'lifetime',
                title: 'Lifetimes',
                idea: "A name such as `'a` says which argument a returned loan looks into.",
                explain: [
                    'It does nothing while the program runs. It connects loans, so the compiler can check that the owner is still there.',
                    'With one borrowed argument, or `&self`, the compiler fills it in. You mostly read past them.',
                    "`&'static str` is valid until the program ends: a literal. `Field<'_>` means there’s a loan inside.",
                ],
                php: 'No equivalent. PHP keeps a value alive while anyone has it.',
                example: `fn longer<'a>(a: &'a str, b: &'a str) -> &'a str {
    if b.len() > a.len() { b } else { a }
}`,
                check: [
                    'A struct full of lifetimes is hard to use. Would owned fields do?',
                    'A function that makes new text returns `String`. No lifetime can change that.',
                ],
                ref: {
                    path: 'src/support/rules.rs',
                    anchor: 'impl ValidationRule for AttachmentFile',
                    note: 'The `Field` borrows the submitted value.',
                },
            },
            {
                id: 'clone',
                title: 'Cloning',
                idea: '`.clone()` makes a second copy so two places can each own one.',
                explain: [
                    'Cloning a name for an email is fine. Cloning a large list in a loop costs time and memory.',
                    'Cloning a query builder copies the question, not the rows.',
                    '`Arc<T>` is a shared, counted owner. Cloning it is cheap and points at the same value.',
                ],
                php: 'PHP strings and arrays are copied when changed, automatically.',
                example: `let project_ids = my_projects(&user);
let open = open_tasks(project_ids.clone()); // used again below
let done = done_tasks(project_ids);         // last use: move it`,
                check: [
                    'AI often adds `.clone()` just to satisfy the compiler. Would a borrow work?',
                    'Changing a clone doesn’t change the original.',
                ],
                ref: {
                    path: 'src/http/handlers/dashboard.rs',
                    anchor: 'async fn stats_for(user_id: i64',
                    note: '`is_in` takes the builder by value, but this function only borrowed it (`&Builder`), so it makes its own copy.',
                },
            },
        ],
    },
    {
        id: 'behaviour',
        title: 'Adding behaviour',
        summary: 'Where the functions live, and how types agree on a contract.',
        concepts: [
            {
                id: 'impl',
                title: 'impl blocks',
                idea: '`impl Task { … }` attaches functions to `Task`.',
                explain: [
                    '`&self` reads, `&mut self` changes, `self` consumes. Without any of them it’s like a static method.',
                    '`::` calls through the type (`Task::open()`). `.` calls on a value (`task.is_done()`).',
                    'The last line without a semicolon is the return value. A semicolon there throws it away.',
                ],
                php: 'Methods of a class, written outside the property list. `Self` is the type itself.',
                example: `impl Task {
    fn is_late(&self, today: Date) -> bool {
        self.due_on < today   // no semicolon: returned
    }
}`,
                check: ['Is business logic in the right place: model, action or handler?'],
                ref: {
                    path: 'src/models/task.rs',
                    anchor: 'impl Task {',
                    note: 'Two kinds of function: conditions for queries, and a question about one task.',
                },
            },
            {
                id: 'trait',
                title: 'Traits',
                idea: 'A trait is a list of functions a type promises to provide.',
                explain: [
                    '`impl Broadcast for TaskChanged` means “here is how TaskChanged broadcasts itself”.',
                    'An empty `impl Searchable for Task {}` accepts the defaults.',
                    '`impl IntoCreate<Task>` as a return type means “some type that does this; its name doesn’t matter”.',
                    'A method from a trait works only when the trait is imported. That’s what `laravel::prelude::*` is for.',
                ],
                php: 'An interface with optional default methods. PHP’s “traits” are something else.',
                example: `trait Notify {
    fn channel(&self) -> &str { "mail" } // default
}

impl Notify for User {}`,
                check: [
                    'Is there a trait with only one type using it? It may be needless indirection.',
                    '`impl From<A> for B` is what makes `.into()` work. Find it to see the conversion.',
                ],
                ref: {
                    path: 'src/events/mod.rs',
                    anchor: 'impl Broadcast for TaskChanged',
                    note: 'The framework asks every broadcast event the same question.',
                },
            },
            {
                id: 'dyn',
                title: 'dyn and Box',
                idea: '`dyn Trait` is “some type with these abilities, known only while running”.',
                explain: [
                    '`impl Trait` is one type, fixed while compiling. `dyn Trait` is looked up while running.',
                    'Its size isn’t known, so it always sits behind a pointer: `&dyn`, `Box<dyn …>`, `Arc<dyn …>`.',
                    '`Box<T>` puts a value on the heap and owns it. `Arc<T>` does too, with many owners.',
                ],
                php: 'Type-hinting an interface. In PHP every method call works like `dyn`.',
                example: `let all: Vec<Box<dyn Notifier>> = vec![
    Box::new(Email),
    Box::new(Sms { sender }),
];`,
                check: ['Is the set of types fixed and ours? An enum is simpler than `dyn`.'],
                ref: {
                    path: 'src/services/file_scanner.rs',
                    anchor: '#[singleton(as = dyn FileScanner)]',
                    lines: 4,
                    note: 'The one line that decides which scanner the app uses.',
                },
            },
            {
                id: 'closure',
                title: 'Closures',
                idea: '`|x| …` is a small function without a name.',
                explain: [
                    'It can use variables around it. `move` makes it take ownership of them.',
                    '`async move || …` is a closure to run later. Lazy props, cache and locks use it so the work only happens when needed.',
                    '`|_|` ignores the argument. `||` takes none.',
                ],
                php: '`fn ($x) => …`. `move` is close to `use ($x)`.',
                example: `let names: Vec<String> = users
    .iter()
    .map(|user| user.name.to_uppercase())
    .collect();`,
                check: ['Is a slow query awaited outside the closure? Then the prop isn’t lazy any more.'],
                ref: {
                    path: 'src/http/handlers/projects.rs',
                    anchor: 'members => inertia::lazy(async move || members_of',
                    lines: 2,
                    note: 'The query runs only if the page asks for `members`.',
                },
            },
            {
                id: 'iterator',
                title: 'Iterators',
                idea: 'A chain that describes the work. It runs when something collects the result.',
                explain: [
                    '`iter()` lends each item. `into_iter()` gives each one away.',
                    '`collect()` builds the list. The type on the left decides which kind.',
                    'A query builder also uses `filter` and `get`, but that’s SQL. After `get().await?` you’re in memory.',
                ],
                php: 'Like `collect($users)->filter()->map()`, but lazy.',
                example: `let late = tasks
    .iter()
    .filter(|task| !task.is_done())
    .count();`,
                check: ['Is everything loaded, then filtered in Rust? The database should usually filter.'],
                ref: {
                    path: 'src/reports.rs',
                    anchor: 'pub async fn daily_throughput',
                    note: 'Builds 14 days, filling the ones the database had no row for.',
                },
            },
        ],
    },
    {
        id: 'failure',
        title: 'Errors and async',
        summary: 'Two marks carry most of the control flow: `?` and `.await`. Learn to see them.',
        concepts: [
            {
                id: 'result',
                title: 'Result and ?',
                idea: '`Result` is `Ok(value)` or `Err(error)`. `?` unwraps the first and returns the second.',
                explain: [
                    'Every `?` is a place the function can leave early.',
                    '`laravel::Result<T>` is the same with Laravel’s error type. An error that reaches the framework becomes a response: 404, 403, 422 or 500.',
                    '`Ok(())` means “it worked, and there’s nothing to return”.',
                    '`??` unwraps twice: the first is an infrastructure failure, the second is the expected refusal.',
                ],
                php: 'Instead of exceptions. `?` is like letting an exception bubble up, but you can see it.',
                example: `async fn show(id: i64) -> laravel::Result<Page> {
    let task = Task::find_or_fail(id).await?; // leaves with a 404
    Ok(inertia::render("Tasks/Show", props! { task }))
}`,
                check: [
                    '`let _ = save().await;` and `.ok()` drop the error silently.',
                    'What was already saved when a later `?` leaves? Should it all be one transaction?',
                ],
                ref: {
                    path: 'src/http/handlers/auth/session.rs',
                    anchor: 'pub async fn store(auth: Auth<User>',
                    note: 'Find each way out of this function.',
                },
            },
            {
                id: 'from',
                title: 'From, into and ?',
                idea: '`impl From<A> for B` says how an A becomes a B. `.into()` and `?` both use it.',
                explain: [
                    '`?` calls it on the error, so one function can meet many kinds of error and return one.',
                    '`#[from]` in a `thiserror` enum writes it for you.',
                    '`impl Into<String>` as an argument accepts `"text"` and `String`.',
                ],
                php: 'Like a named constructor `fromUser()`, except the language calls it for you.',
                example: `impl From<ParseIntError> for TaskError {
    fn from(error: ParseIntError) -> Self {
        Self::BadNumber(error)
    }
}

let hours: i64 = text.parse()?; // converted on the way out`,
                check: ['Does a conversion lose the reason for a failure?'],
                ref: {
                    path: 'src/models/user.rs',
                    anchor: 'impl From<&User> for Address',
                    note: '`Some(self.into())`, a few lines below, uses it.',
                },
            },
            {
                id: 'async',
                title: 'async and await',
                idea: 'An async call does nothing until you `.await` it.',
                explain: [
                    '`.await` pauses this request and lets the thread serve others.',
                    'Two awaits in a row run one after the other. `task::try_join!` runs them together.',
                    'Slow computation or a blocking call between awaits holds up other requests.',
                ],
                php: 'PHP blocks the whole worker while it waits for the database.',
                example: `let user = find_user().await?;   // first this
let posts = find_posts().await?; // then this

let (user, posts) = task::try_join!(find_user(), find_posts())?; // together`,
                check: [
                    'Is `.await` missing? The compiler only warns (“unused … must be used”), and nothing runs.',
                    'Is there an `.await` inside a `for` loop? It may be an N+1 query.',
                ],
                ref: {
                    path: 'src/http/handlers/dashboard.rs',
                    anchor: 'task::try_join!(',
                    lines: 12,
                    note: 'Four counts waited on together: they take turns on one thread while each waits for the database.',
                },
            },
            {
                id: 'shared',
                title: 'Shared state',
                idea: 'Anything that outlives one request is shared by all of them.',
                explain: [
                    'Types that are safe to send to or share between threads are `Send` and `Sync`. The compiler checks this; you rarely write it.',
                    '`static` and `#[singleton]` values live as long as the program. `Mutex` lets one user change a value at a time.',
                    'With several servers, memory isn’t shared between them. Use the cache or the database.',
                ],
                php: 'PHP forgets everything after the response, so this can’t go wrong there.',
                example: `static HITS: AtomicU64 = AtomicU64::new(0); // every request, every user

async fn show() -> String {
    HITS.fetch_add(1, Ordering::Relaxed);
    "counted".to_string()
}`,
                check: ['Is per-user data in a `static` or a singleton? It can leak to another user.'],
                ref: {
                    path: 'src/support/actor.rs',
                    anchor: 'pub fn set(user_id: i64)',
                    note: 'Request context instead of a global: each request sees only its own actor.',
                },
            },
        ],
    },
    {
        id: 'generated',
        title: 'Attributes and macros',
        summary:
            'This is where the framework lives. `#[…]` changes the item below it, and a name ending in `!` is a macro that writes code.',
        concepts: [
            {
                id: 'attribute',
                title: 'Attributes',
                idea: '`#[…]` gives the compiler or the framework instructions about the next item.',
                explain: [
                    '`#[model]`, `#[laravel::input]`, `#[job]`, `#[listener]` and `#[policy]` turn plain Rust into framework pieces.',
                    'On a field they adjust that field: `#[validate(required)]`, `#[serde(skip)]`, `#[belongs_to]`.',
                    'What’s inside the parentheses is checked when you compile, so a typo is usually an error.',
                ],
                php: 'Like PHP’s `#[Attribute]`, but they generate code while compiling, with no reflection.',
                example: `#[job(queue = "exports", tries = 3)]   // how it runs
impl EmailExport {
    async fn handle(self) -> laravel::Result<()> { … }
}`,
                check: [
                    'Read attributes first: limits, retries, rules and authorization are there, not in the body.',
                    'Does a retried job (`tries`) stay safe if it runs twice?',
                ],
                ref: {
                    path: 'src/http/handlers/project_tasks.rs',
                    anchor: 'pub struct NewTask',
                    note: 'Authorization, rules and labels, all before the handler runs.',
                },
            },
            {
                id: 'derive',
                title: 'derive',
                idea: '`#[derive(…)]` writes standard trait code for you.',
                explain: [
                    '`Debug` prints it for developers. `Clone` and `Copy` duplicate it. `PartialEq` compares it.',
                    '`Serialize` turns it into JSON, `Deserialize` reads it back.',
                    'In this framework, `Event`, `Queueable`, `Mailable` and `Enum` are derives too.',
                ],
                php: 'No equivalent. It replaces boilerplate methods.',
                example: `#[derive(Clone, Debug, Serialize)]
pub struct Stats { open: u64, done: u64 }`,
                check: ['`Serialize` sends every field unless it’s skipped. `Debug` can print a secret in the logs.'],
                ref: { path: 'src/models/task.rs', anchor: 'pub enum TaskStatus {' },
            },
            {
                id: 'macro',
                title: 'Macros',
                idea: 'A name ending in `!` is code that writes code, so it can have its own syntax.',
                explain: [
                    '`create!`, `update!` and `props!` look like structs but aren’t. `=>` inside `props!` is the macro’s own syntax.',
                    'The standard ones are `format!`, `vec!` and `matches!`.',
                    '`db::raw!` and `db::query!` bind `{value}` as a parameter. They aren’t joining text.',
                ],
                php: 'No equivalent. The closest are Blade directives, which also turn into code.',
                example: `let count = db::raw!("count(case when done_at >= {since} then 1 end)");
//                                         bound, not pasted ^`,
                check: [
                    'SQL built with `format!` and user input is an injection risk.',
                    '`panic!`, `todo!` and `unreachable!` stop the current work. They shouldn’t be in normal paths.',
                ],
                ref: {
                    path: 'src/reports.rs',
                    anchor: 'pub async fn leaderboard',
                    note: '`{since}` is a bound value inside the raw SQL.',
                },
            },
        ],
    },
    {
        id: 'organisation',
        title: 'Finding your way',
        summary: 'How files become a program, and how Laravel hands a handler what it needs.',
        concepts: [
            {
                id: 'module',
                title: 'Modules',
                idea: 'A file is part of the app only when a `mod` line names it.',
                explain: [
                    '`pub mod jobs;` loads `jobs.rs` or `jobs/mod.rs`.',
                    '`crate::` starts at this app. `super::` is one level up. `laravel::` is the framework.',
                    '`use` shortens a path. `pub use` also offers it to others from here.',
                ],
                php: 'Namespaces, but declared by hand. There’s no autoloading.',
                example: `pub mod reports;                  // load the file
use crate::models::{Task, User};  // short names
pub use task::Task;               // share it from here`,
                check: ['Is something `pub` that only this file uses?'],
                ref: {
                    path: 'src/lib.rs',
                    anchor: 'pub mod actions;',
                    lines: 21,
                    note: 'The whole app, as a table of contents.',
                },
            },
            {
                id: 'extractor',
                title: 'Handler arguments',
                idea: 'A handler asks for what it needs by type, and Laravel supplies it.',
                explain: [
                    '`Authenticated(user): Authenticated<User>` unpacks the wrapper, so `user` is ready to use.',
                    '`project: Project` is loaded from the URL. A missing one is a 404 before the body runs.',
                    '`Valid(input): Valid<NewTask>` is validated and authorized before the body runs.',
                    'The return type says what the browser gets: `Page`, `Redirect`, `Json<T>`.',
                ],
                php: 'Controller injection, route model binding and form requests.',
                example: `pub async fn store(
    Authenticated(user): Authenticated<User>, // who
    project: Project,                         // where
    Valid(input): Valid<NewTask>,             // what
) -> laravel::Result<Redirect>                // answer`,
                check: [
                    'Is there an `authorize` rule or a policy check? Being logged in isn’t permission.',
                    'Does the model in the URL belong to this user or project?',
                ],
                ref: {
                    path: 'src/http/handlers/project_tasks.rs',
                    anchor: 'pub async fn store(',
                    note: 'Who, where, what, and the answer.',
                },
            },
        ],
    },
];

export const concepts = chapters.flatMap((chapter) => chapter.concepts);

export interface WalkLine {
    code: string;
    note: string;
}

export const walkthrough: { title: string; path: string; lines: WalkLine[] } = {
    title: 'Read one real function',
    path: 'src/http/handlers/project_tasks.rs',
    lines: [
        {
            code: 'Valid(input): Valid<NewTask>,',
            note: 'Unpacks the checked form. The rules and the permission check are on `NewTask`, so read that struct first.',
        },
        {
            code: ') -> laravel::Result<Redirect> {',
            note: 'Ends in a redirect or an error. Nothing else is possible.',
        },
        {
            code: 'return Err(ProjectArchived { name: project.name }.into());',
            note: '`project.name` moves into the error, which is fine because we’re leaving. `.into()` converts it to Laravel’s error, and `app.rs` turns that into a 423 page.',
        },
        {
            code: 'if let Some(assignee_id) = input.assignee_id',
            note: 'Continues only if an assignee was sent. `&&` adds a second condition that uses it.',
        },
        {
            code: '&& !project.has_member(assignee_id).await?',
            note: 'Asks the database. `.await` waits, `?` leaves if the query failed, and `!` reverses the answer.',
        },
        {
            code: 'invalid!(assignee_id => "Assign the task to a project member.");',
            note: 'Returns a validation error on that field. The function stops here.',
        },
        {
            code: 'let status = input.status.unwrap_or(TaskStatus::Todo);',
            note: '`unwrap_or` has a fallback, so it can’t panic. `unwrap()` could.',
        },
        {
            code: 'let mut task = create!(Task {',
            note: '`mut` because `update!` changes it further down.',
        },
        {
            code: 'project: &project,',
            note: 'Lends the project so the new task can point at it. `user` is lent the same way because it’s used again later.',
        },
        {
            code: '..&input',
            note: 'Takes the other fields from the form. `#[fill(skip)]` on the struct keeps some out.',
        },
        {
            code: 'if status != TaskStatus::Todo {',
            note: 'Works because `TaskStatus` derives `PartialEq`.',
        },
        {
            code: 'Ok(Redirect::back())',
            note: 'No semicolon: this is the return value.',
        },
    ],
};

export interface Exercise {
    title: string;
    code: string;
    question: string;
    answer: string;
}

export const exercises: Exercise[] = [
    {
        title: 'The quiet failure',
        question: 'It compiles. What does the user see if the email fails?',
        code: `task.delete().await?;
let _ = mail::to(&owner).send(TaskDeleted { title }).await;
Ok(Redirect::back())`,
        answer: 'A success. `let _ =` throws the error away and nothing is logged. Use `?`, or report the error and carry on. If the email can wait, queue it.',
    },
    {
        title: 'One query too many',
        question: 'How many queries run for 200 tasks?',
        code: `let tasks = Task::query().get().await?;
for task in &tasks {
    let owner = User::find_or_fail(task.creator_id).await?;
    lines.push(format!("{} by {}", task.title, owner.name));
}`,
        answer: '201. `.await` inside the loop runs one per task. Load them together with `.with(Task::creator)`: two queries.',
    },
    {
        title: 'Logged in, but allowed?',
        question: 'What’s missing?',
        code: `pub async fn destroy(
    Authenticated(user): Authenticated<User>,
    task: Task,
) -> laravel::Result<Redirect> {
    task.delete().await?;
    Ok(Redirect::to("/tasks"))
}`,
        answer: 'Permission. Any logged-in person can delete any task by changing the URL. Check `TaskPolicy::delete` first. A clue: `user` is never used, and the compiler warns about that.',
    },
    {
        title: 'The clone that changes nothing',
        question: 'What’s the project’s name after this?',
        code: `fn rename(project: &Project) {
    let mut copy = project.clone();
    copy.name = "New name".to_string();
}`,
        answer: 'The old one. Only the copy changed, and it’s freed at the end of the function. The function needs `&mut Project`, and a database update to save it.',
    },
    {
        title: 'The case nobody decided',
        question: 'You add a `Guest` role next month. What happens?',
        code: `match role {
    MemberRole::Viewer => Access::deny("Read only."),
    _ => Access::allow(),
}`,
        answer: 'Guests get full access, and the compiler says nothing. List the roles that are allowed and drop the `_`, so a new role won’t compile until someone decides.',
    },
    {
        title: 'Text pasted into SQL',
        question: 'Why is the second one safe?',
        code: `let sql = format!("select * from tasks where title = '{title}'");

let rows = db::query!("select * from tasks where title = {title}");`,
        answer: '`format!` builds text, so a title with a quote in it can change the SQL. `db::query!` is a macro that sends `{title}` separately as a bound value.',
    },
];

/** The messages you’ll meet most. `npm run check:learning` checks every code exists and every lesson id is real. */
export interface CompilerMessage {
    /** Rust’s error code; run `rustc --explain E0382` for the long version. Empty when there’s none. */
    code: string;
    message: string;
    meaning: string;
    fix: string;
    lesson: string;
}

export const compilerMessages: CompilerMessage[] = [
    {
        code: 'E0382',
        message: 'borrow of moved value / use of moved value',
        meaning: 'You gave it away, then used it again.',
        fix: 'Lend it with `&`, reorder the lines, or `.clone()` if two owners are really needed.',
        lesson: 'ownership',
    },
    {
        code: 'E0499',
        message: 'cannot borrow `x` as mutable more than once at a time',
        meaning: 'Two `&mut` loans of the same value are alive together.',
        fix: 'Finish with the first loan before taking the second; often a smaller block `{ }` does it.',
        lesson: 'ownership',
    },
    {
        code: 'E0502',
        message: 'cannot borrow `x` as mutable because it is also borrowed as immutable',
        meaning:
            'Something is still reading it while you try to change it, for example pushing to a `Vec` while looping over it.',
        fix: 'Collect what you need first, then change it.',
        lesson: 'ownership',
    },
    {
        code: 'E0505',
        message: 'cannot move out of `x` because it is borrowed',
        meaning: 'You give the value away while a loan of it is still in use.',
        fix: 'Use the loan up first, or clone before moving.',
        lesson: 'ownership',
    },
    {
        code: 'E0507',
        message: 'cannot move out of `x` which is behind a shared reference',
        meaning: 'You only have a loan, but the code tries to take the value (often a `String` field).',
        fix: 'Borrow the field (`&task.title`), clone it, or use `.as_ref()` / `.as_deref()` on an `Option`.',
        lesson: 'ownership',
    },
    {
        code: 'E0596',
        message: 'cannot borrow `x` as mutable, as it is not declared as mutable',
        meaning: 'The variable isn’t `mut`, so nothing may change it.',
        fix: 'Write `let mut x`, or take `&mut` in the function’s signature.',
        lesson: 'ownership',
    },
    {
        code: 'E0384',
        message: 'cannot assign twice to immutable variable',
        meaning: 'Variables can’t change unless they say `mut`.',
        fix: 'Add `mut`, or use a new `let` (shadowing) if it’s really a new value.',
        lesson: 'syntax',
    },
    {
        code: 'E0308',
        message: 'mismatched types',
        meaning:
            'A value of one type is used where another is expected. Often a stray `;` (found `()`), or `&str` where `String` is needed.',
        fix: 'Remove the `;` on the last line, or convert: `.to_string()`, `&`, `Some(x)`, `.into()`.',
        lesson: 'syntax',
    },
    {
        code: 'E0425',
        message: 'cannot find value `x` in this scope',
        meaning: 'A typo, or the variable was declared inside a block that has ended.',
        fix: 'Check the spelling and where it was declared.',
        lesson: 'syntax',
    },
    {
        code: 'E0061',
        message: 'this function takes 2 arguments but 1 argument was supplied',
        meaning: 'No default arguments and no optional arguments in Rust.',
        fix: 'Pass every argument; for optional ones the function takes an `Option`.',
        lesson: 'syntax',
    },
    {
        code: 'E0594',
        message: 'cannot assign to immutable static item',
        meaning: 'A `static` is shared by every thread, so it can’t be changed directly.',
        fix: 'Use an atomic or a `Mutex`, or better, the request context or the database.',
        lesson: 'running',
    },
    {
        code: 'E0106',
        message: 'missing lifetime specifier',
        meaning: 'A function returns a loan, and Rust can’t tell which argument it comes from.',
        fix: "Name it with `'a`, or return an owned value such as `String`.",
        lesson: 'lifetimes',
    },
    {
        code: 'E0515',
        message: 'cannot return reference to local variable',
        meaning: 'The value is dropped when the function ends, so a loan of it would point at nothing.',
        fix: 'Return the value itself instead of a reference.',
        lesson: 'lifetimes',
    },
    {
        code: 'E0597',
        message: '`x` does not live long enough',
        meaning: 'A loan is used after the value it points at was dropped.',
        fix: 'Declare the value earlier (in an outer block), or own a copy.',
        lesson: 'lifetimes',
    },
    {
        code: 'E0716',
        message: 'temporary value dropped while borrowed',
        meaning:
            'You borrowed from a value that was never stored in a variable, so it was dropped at the end of the line.',
        fix: 'Put the value in a `let` first, then borrow from it.',
        lesson: 'lifetimes',
    },
    {
        code: 'E0004',
        message: 'non-exhaustive patterns: `X` not covered',
        meaning: 'A `match` forgot a case.',
        fix: 'Decide what that case does. Don’t reach for `_` first.',
        lesson: 'types',
    },
    {
        code: 'E0282',
        message: 'type annotations needed (E0283 when it’s `collect()`)',
        meaning: 'Rust can’t work out a type, usually for `collect()` or `parse()`.',
        fix: 'Write the type on the variable (`let ids: Vec<i64>`) or use the turbofish (`parse::<i64>()`).',
        lesson: 'types',
    },
    {
        code: 'E0277',
        message:
            'the trait bound `T: Trait` is not satisfied / the `?` operator can only be used in a function that returns `Result`',
        meaning: 'The type lacks an ability something needs. For `?`, the function has no way to return an error.',
        fix: 'Add a `derive` or an `impl`, or change the function to return `Result`.',
        lesson: 'traits',
    },
    {
        code: 'E0599',
        message: 'no method named `x` found',
        meaning: 'The type doesn’t have that method, or its trait isn’t imported.',
        fix: 'Import the trait (`use …;`, often via the prelude) or add the bound `T: Trait`.',
        lesson: 'traits',
    },
    {
        code: 'E0373',
        message: 'closure may outlive the current function, but it borrows `x`',
        meaning: 'A closure or async block that runs later borrows a local variable.',
        fix: 'Add `move` so it owns what it uses; clone first if you still need the value.',
        lesson: 'async',
    },
    {
        code: 'E0728',
        message: '`await` is only allowed inside `async` functions and blocks',
        meaning: 'Only async code can wait.',
        fix: 'Make the function `async fn`, or wrap the code in `async { }`.',
        lesson: 'async',
    },
    {
        code: '',
        message: 'future cannot be sent between threads safely',
        meaning: 'Something not thread-safe (an `Rc`, a `std::sync::MutexGuard`) is held across an `.await`.',
        fix: 'Drop it before the `.await`, often by closing a block `{ }` first.',
        lesson: 'async',
    },
    {
        code: 'E0433',
        message: 'failed to resolve: use of undeclared type or module',
        meaning: 'The name isn’t in scope in this file.',
        fix: 'Add a `use` line, or write the full path (`crate::models::Task`).',
        lesson: 'modules',
    },
    {
        code: 'E0432',
        message: 'unresolved import',
        meaning: 'The path in a `use` line doesn’t exist, or a module isn’t declared with `mod`.',
        fix: 'Check the path from `crate::`, and that the module is declared in its parent.',
        lesson: 'modules',
    },
    {
        code: 'E0603',
        message: '`x` is private',
        meaning: 'The item isn’t `pub`, so it can’t be used from outside its module.',
        fix: 'Make it `pub` (or `pub(crate)`), or use a public function that exposes it.',
        lesson: 'modules',
    },
];
