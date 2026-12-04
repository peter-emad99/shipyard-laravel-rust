import { moreLessons } from './course-more';
import { outline } from './outline';
import type { CodeRef } from './source';

/**
 * The lessons that teach the language's way of thinking, in order. `language.ts` is the reference
 * for looking one thing up; each of its concepts links to the lesson that explains it. The broken
 * examples and their messages are real compiler output, shortened.
 */
export interface Lesson {
    /** Also the last part of its URL and the name of its practice file. */
    id: keyof typeof outline;
    title: string;
    /** The question to ask yourself while reading code. */
    question: string;
    intro: string;
    php: { code: string; note: string };
    why: string[];
    diagram: Diagram;
    parts: Part[];
    broken: { code: string; error: string; meaning: string };
    fixes: { title: string; code: string; when: string }[];
    app: CodeRef[];
    /** Answered from memory, before the exercises. */
    recall: { question: string; answer: string }[];
    practice: string[];
    /** A small change to the app itself. */
    change: { title: string; steps: string[]; path: string };
    /** Concepts in the reference that belong to this lesson. */
    concepts: string[];
    book: { label: string; href: string };
}

export interface Part {
    title: string;
    text: string[];
    code?: string;
}

export interface Diagram {
    caption: string;
    steps: { code: string; note: string; columns: { title: string; boxes: Box[] }[] }[];
}

export interface Box {
    name: string;
    value: string;
    /** `owner` frees it, `loan` only looks, `gone` can no longer be used. */
    kind: 'owner' | 'loan' | 'gone' | 'plain';
}

const book = (page: string, label: string) => ({ label, href: `https://doc.rust-lang.org/book/${page}.html` });

export const course = {
    title: 'Learn Rust',
    intro: 'How to read Rust, how a Rust program runs, and how it thinks, for someone who knows PHP and JavaScript. Every lesson uses this app’s own Laravel code.',
    steps: [
        { name: 'Understand', text: 'The behaviour, next to PHP and JavaScript, and a picture to step through.' },
        { name: 'Read', text: 'The ideas, broken code, and the same thing in this app.' },
        { name: 'Predict', text: 'Say what the code does before you see the answer. This is where the model forms.' },
        { name: 'Write', text: 'Exercises in `learn-rust/`, then a small change in the app.' },
    ],
    short: 'Short on time? The ★ reader track (Syntax, Modules, How a program runs, Ownership, Errors and Async) is enough to follow this app’s code.',
    tutor: 'I’m doing the “{title}” lesson. Don’t give me the solution. Here is my code and the compiler’s message. Ask me one question that leads me to the cause, then wait for my answer.',
};

const firstLessons: Lesson[] = [
    {
        id: 'syntax',
        title: outline.syntax,
        question: 'What is this piece called, and what does it do?',
        intro: 'Rust looks crowded at first because it says in symbols what PHP and JavaScript leave unsaid. There are about twenty. Learn to name them, and you can read any line.',
        php: {
            code: `public function total(array $items): int
{
    $sum = 0;
    foreach ($items as $item) {
        $sum += $item->hours;
    }
    return $sum;
}`,
            note: 'The same in Rust: `fn total(items: &[Item]) -> i64 { items.iter().map(|item| item.hours).sum() }`. Name first, then type. The last line is the result.',
        },
        why: [
            'Almost everything is an *expression*: it has a value. A block, an `if` and a `match` can all stand after `let x =`.',
            'The type comes after the name: `id: i64`. You write types in signatures and fields; inside functions the compiler works them out.',
            'Symbols carry meaning. `&` lends, `?` may leave, `.await` may wait, `!` is a macro. When you read code for the first time, look at those first.',
            'Data (`struct`, `enum`) and functions (`impl`) are written apart. Read the data first.',
        ],
        diagram: {
            caption: 'Reading a signature in four looks',
            steps: [
                {
                    code: 'pub async fn store(user: &User, input: NewTask) -> laravel::Result<Task>',
                    note: 'First the words in front: who may call it, and does it wait?',
                    columns: [
                        {
                            title: 'Look at',
                            boxes: [
                                { name: 'pub', value: 'visible outside', kind: 'owner' },
                                { name: 'async', value: 'has to be awaited', kind: 'owner' },
                            ],
                        },
                    ],
                },
                {
                    code: 'pub async fn store(user: &User, input: NewTask) -> laravel::Result<Task>',
                    note: 'Then the arguments. Is there a `&`?',
                    columns: [
                        {
                            title: 'Look at',
                            boxes: [
                                { name: 'user: &User', value: 'only looks', kind: 'loan' },
                                { name: 'input: NewTask', value: 'takes it', kind: 'owner' },
                            ],
                        },
                    ],
                },
                {
                    code: 'pub async fn store(user: &User, input: NewTask) -> laravel::Result<Task>',
                    note: 'Then the result, from the outside in.',
                    columns: [
                        {
                            title: 'Look at',
                            boxes: [
                                { name: 'Result', value: 'it can fail', kind: 'loan' },
                                { name: 'Task', value: 'when it works, you own a new Task', kind: 'owner' },
                            ],
                        },
                    ],
                },
                {
                    code: 'let task = Task::find_or_fail(id).await?;',
                    note: 'Inside, look for the marks: `.await` is where it waits, `?` is where it can leave.',
                    columns: [
                        {
                            title: 'Look at',
                            boxes: [
                                { name: '::', value: 'called on the type', kind: 'plain' },
                                { name: '.await', value: 'waits here', kind: 'loan' },
                                { name: '?', value: 'may leave here', kind: 'gone' },
                            ],
                        },
                    ],
                },
            ],
        },
        parts: [
            {
                title: 'Variables and functions',
                text: [
                    '`let` can’t change; `let mut` can. `const` is a fixed value known while compiling.',
                    'No `;` on the last line: that’s the result. `return` is only for leaving early.',
                    'There are no default or named arguments. Functions take a struct, or methods are chained.',
                ],
                code: `const LIMIT: i64 = 100;

fn capped(hours: i64) -> i64 {
    if hours > LIMIT {
        return LIMIT; // leave early
    }
    hours // the result
}`,
            },
            {
                title: 'if, match and let … else',
                text: [
                    'No parentheses around the condition, and the braces are required.',
                    '`if let` runs when a pattern fits. `let … else` leaves when it doesn’t, and keeps the rest of the function flat.',
                ],
                code: `let size = if hours > 8 { "big" } else { "small" };

if let Some(id) = task.assignee_id {
    notify(id);
}

let Some(id) = task.assignee_id else {
    return;
};`,
            },
            {
                title: 'Loops',
                text: [
                    '`for x in &list` looks at each item. Without the `&` it takes them. `0..3` is 0, 1, 2 and `0..=3` includes 3.',
                    '`while let` goes on as long as the pattern fits. `loop` is for ever, until `break`.',
                ],
                code: `for (index, task) in tasks.iter().enumerate() {
    println!("{index}: {}", task.title);
}

while let Some(task) = queue.pop() {
    run(task);
}`,
            },
            {
                title: 'Structs, impl and calling',
                text: [
                    'There’s no `new` keyword. By habit, types have a function called `new`.',
                    '`&self` looks, `&mut self` changes, `self` takes. No self: call it on the type with `::`.',
                    'The same name on both sides can be written once: `Task { title }`. `..` fills in the rest.',
                ],
                code: `struct Task { title: String, done: bool }

impl Task {
    fn new(title: &str) -> Self {
        Self { title: title.to_string(), done: false }
    }
    fn finish(&mut self) {
        self.done = true;
    }
}

let mut task = Task::new("Plan");
task.finish();`,
            },
            {
                title: 'Printing while you learn',
                text: [
                    '`{}` is for people (`Display`), `{:?}` for developers (`Debug`), `{:#?}` the same on several lines.',
                    '`dbg!(&task)` prints the file, the line and the value, like `dump()`, and gives the value back.',
                ],
                code: `println!("{name} has {} tasks", tasks.len());
println!("{task:?}");
let total = dbg!(a + b);`,
            },
        ],
        broken: {
            code: `fn ten(a: i32) -> i32 {
    a * 10;
}`,
            error: `error[E0308]: mismatched types
  | fn ten(a: i32) -> i32 {
  |    ---            ^^^ expected \`i32\`, found \`()\`
  |    |
  |    implicitly returns \`()\` as its body has no tail or \`return\` expression
  |     a * 10;
  |           - help: remove this semicolon to return this value`,
            meaning:
                'The semicolon ended the line and threw the value away. `()`, called unit, is the value “nothing”.',
        },
        fixes: [
            { title: 'Remove the semicolon', code: 'a * 10', when: 'It’s the result. The normal way.' },
            { title: 'Say return', code: 'return a * 10;', when: 'Only when leaving early. It also works here.' },
        ],
        app: [
            {
                path: 'src/console/overdue_tasks.rs',
                anchor: 'pub async fn overdue_tasks(',
                note: 'Read it with the four looks. It has attributes, early return, a chain, closures and macros.',
            },
            {
                path: 'src/jobs/export_project.rs',
                anchor: 'async fn csv(&self) -> laravel::Result<String>',
                note: '`let mut`, `while let`, `format!`, and `Ok(csv)` at the end.',
            },
        ],
        recall: [
            {
                question: 'When do you write `::` and when `.`?',
                answer: '`::` on a type or module (`Task::new`), `.` on a value (`task.finish()`).',
            },
            {
                question: 'What does a `;` on the last line change?',
                answer: 'The value is thrown away, and the block gives `()`.',
            },
            {
                question: 'Read aloud: `let Some(id) = task.assignee_id else { return; };`',
                answer: 'If there’s an assignee, call it id and go on. Otherwise leave.',
            },
        ],
        practice: [
            'Give a value from if',
            'Match with ranges and conditions',
            'Loop over borrowed items',
            'Write an impl',
            'Fix: semicolon, mut, truthiness',
        ],
        change: {
            title: 'Read before you write',
            steps: [
                'Open `src/http/handlers/task_attachments.rs`. Name every symbol in `store` aloud. Check yourself with the table in this lesson.',
                'Put `dbg!(&name);` after `let name`, upload a file, and find the line in the server output.',
                'Take it out again.',
            ],
            path: 'src/http/handlers/task_attachments.rs',
        },
        concepts: ['struct', 'impl'],
        book: book('ch03-00-common-programming-concepts', 'Rust Book 3: Common concepts'),
    },
    {
        id: 'running',
        title: outline.running,
        question: 'What exists right now: which process, which thread, which values?',
        intro: 'You know that PHP starts clean for each request, and that Node has one thread with an event loop. Here is the same picture for Rust, from `cargo build` to the response.',
        php: {
            code: `// PHP: nginx → a free PHP worker → boot Laravel → your code → forget everything

// Node: one process, one thread
// event loop: take a callback → run it to the next await → take another

// Rust: one process, one thread per CPU core
// each thread: take a ready task → run it to the next .await that waits → take another`,
            note: 'Rust is close to Node’s model with several threads, in a program that was compiled before. Without async it’s simply a program that runs from top to bottom.',
        },
        why: [
            '*Compile*: `cargo build` checks everything and writes one machine-code file. Types, lifetimes and generics are done by then. They don’t exist while running.',
            '*Start*: `main()` runs once. Laravel reads the config, registers routes and opens the database pool, and all of it stays in memory.',
            '*Runtime*: the language has no event loop. A library, Tokio, starts the threads and runs your async functions. Laravel starts Tokio for you.',
            '*Request*: each one becomes a *task*, a small value with your function’s variables. Thousands fit in memory. A thread runs it until it has to wait, then takes another.',
            '*End*: when the handler returns, its variables are dropped, in a known order. Nothing global is reset.',
        ],
        diagram: {
            caption: 'One request through the program',
            steps: [
                {
                    code: 'cargo build --release',
                    note: 'All checks happen here. What’s left is machine code, and an optimised build takes out most abstractions.',
                    columns: [
                        {
                            title: 'On disk',
                            boxes: [{ name: 'laravel-rust', value: 'one file', kind: 'owner' }],
                        },
                        { title: 'In memory', boxes: [] },
                    ],
                },
                {
                    code: 'fn main() { app::configure().run() }',
                    note: 'Runs once. It builds what every request will share.',
                    columns: [
                        {
                            title: 'Shared, until it stops',
                            boxes: [
                                { name: 'routes', value: 'read only', kind: 'owner' },
                                { name: 'database pool', value: 'connections', kind: 'owner' },
                                { name: 'singletons', value: 'one of each', kind: 'owner' },
                            ],
                        },
                        {
                            title: 'Threads',
                            boxes: [
                                { name: '1', value: 'idle', kind: 'plain' },
                                { name: '2', value: 'idle', kind: 'plain' },
                            ],
                        },
                    ],
                },
                {
                    code: 'GET /projects and POST /tasks arrive',
                    note: 'Two tasks, on two threads, really at the same moment. Node would take turns.',
                    columns: [
                        {
                            title: 'Shared, until it stops',
                            boxes: [{ name: 'routes, pool, singletons', value: 'lent to both', kind: 'loan' }],
                        },
                        {
                            title: 'Threads',
                            boxes: [
                                { name: '1', value: 'task A: its own user, project', kind: 'owner' },
                                { name: '2', value: 'task B: its own user, input', kind: 'owner' },
                            ],
                        },
                    ],
                },
                {
                    code: 'Project::find(1).await',
                    note: 'A waits for the database. Its variables are parked, and thread 1 is free for C.',
                    columns: [
                        {
                            title: 'Parked',
                            boxes: [{ name: 'task A', value: 'until the rows come', kind: 'loan' }],
                        },
                        {
                            title: 'Threads',
                            boxes: [
                                { name: '1', value: 'task C', kind: 'owner' },
                                { name: '2', value: 'task B', kind: 'owner' },
                            ],
                        },
                    ],
                },
                {
                    code: '} // B’s handler returns',
                    note: 'B’s variables are dropped now. Thread 2 picks A up and continues it: a task may change threads.',
                    columns: [
                        { title: 'Freed', boxes: [{ name: 'task B', value: 'user, input', kind: 'gone' }] },
                        {
                            title: 'Threads',
                            boxes: [
                                { name: '1', value: 'task C', kind: 'owner' },
                                { name: '2', value: 'task A, after its .await', kind: 'owner' },
                            ],
                        },
                    ],
                },
            ],
        },
        parts: [
            {
                title: 'Two times: compiling and running',
                text: [
                    'Ask of every feature: when does it happen? Types, borrows, generics, macros and `#[…]`: while compiling. `Arc`, `Mutex`, `dyn`, `Option`: while running.',
                    'That’s why ownership is free. The check is gone when the program runs; only the `drop` in the right place is left.',
                ],
                code: `cargo check            # only the checks: fast, use it all the time
cargo build            # development: compiles faster, runs slower
cargo build --release  # production: compiles slower, runs fast`,
            },
            {
                title: 'Lazy by default',
                text: [
                    'An iterator is a plan. A future is a plan. A query builder is a plan. Nothing happens until something runs them: `collect()`, `.await`, `get().await`.',
                    'A closure is lazy everywhere, of course. But in JavaScript `map` and an async call start at once, and here they don’t.',
                ],
                code: `let query = Task::query().filter(Task::open()); // no SQL
let future = query.get();                       // still no SQL
let tasks = future.await?;                      // now`,
            },
            {
                title: 'What’s shared, what’s yours',
                text: [
                    'A handler’s variables are its own. `static` and singletons belong to everyone, for as long as the process lives.',
                    'A value changed by several requests needs an `Atomic…`, a `Mutex`, or the database. The compiler won’t let you forget the first two.',
                ],
                code: `static HITS: AtomicU64 = AtomicU64::new(0); // everyone's

async fn show() {
    let mine = 0;                            // only this request's
    HITS.fetch_add(1, Ordering::Relaxed);
}`,
            },
            {
                title: 'Error, panic, exit',
                text: [
                    'An `Err` is a value and goes back to the caller. A panic unwinds this task: values are dropped, and the framework answers 500. Other requests don’t notice.',
                    'Integer overflow panics in development and wraps around in a release build. Use `checked_add` where it matters.',
                ],
            },
        ],
        broken: {
            code: `static HITS: u64 = 0;

fn hit() {
    HITS += 1;
}`,
            error: `error[E0594]: cannot assign to immutable static item \`HITS\`
  |     HITS += 1;
  |     ^^^^^^^^^ cannot assign`,
            meaning:
                'Every thread can see a `static`. Two of them adding at the same time would lose a hit, so a plain number can’t be changed. In Node this would work, because only one thread runs your code.',
        },
        fixes: [
            {
                title: 'An atomic number',
                code: 'static HITS: AtomicU64 = AtomicU64::new(0);\nHITS.fetch_add(1, Ordering::Relaxed);',
                when: 'One number or flag.',
            },
            {
                title: 'A lock',
                code: 'static NAMES: Mutex<Vec<String>> = Mutex::new(Vec::new());\nNAMES.lock().unwrap().push(name);',
                when: 'Anything bigger.',
            },
            {
                title: 'Not in memory',
                code: 'cache::increment(…) or a database column',
                when: 'It must survive a restart, or there are several servers. Usually this one.',
            },
        ],
        app: [
            {
                path: 'src/main.rs',
                anchor: 'fn main() -> ExitCode',
                note: 'Where everything starts. `run()` starts Tokio and then the command, such as `serve`.',
            },
            {
                path: 'src/app.rs',
                anchor: 'pub fn configure()',
                note: 'Runs once, at the start. In PHP this would run for each request.',
            },
            {
                path: 'src/jobs/export_project.rs',
                anchor: 'async fn csv(&self) -> laravel::Result<String>',
                note: '`lazy_by_id` is a plan. `try_next().await` fetches a page of rows when it needs one, so the loop waits on purpose.',
            },
        ],
        recall: [
            {
                question: 'Where’s Rust’s event loop?',
                answer: 'Not in the language. Tokio, a library, has one per worker thread, and Laravel starts it.',
            },
            {
                question: 'What’s left of a type while the program runs?',
                answer: 'Nothing. It was used for checking and for choosing the machine code.',
            },
            {
                question: 'Name three lazy things and what runs them.',
                answer: 'An iterator (`collect`, `for`), a future (`.await`), a query (`get().await`).',
            },
        ],
        practice: [
            'Run a lazy plan',
            'Only as much as needed',
            'Know the drop order',
            'Run a future',
            'Fix: a shared counter',
        ],
        change: {
            title: 'See the model',
            steps: [
                'In `dashboard::show`, add `dbg!(std::thread::current().id());` as the first line and again just before `Ok(inertia::render(`.',
                'Run the app and reload the dashboard a few times. Is it always one thread? Is it the same one before and after the awaits?',
                'Take the lines out again.',
            ],
            path: 'src/http/handlers/dashboard.rs',
        },
        concepts: ['shared'],
        book: book('ch16-00-concurrency', 'Rust Book 16: Concurrency'),
    },
    {
        id: 'memory',
        title: outline.memory,
        question: 'Where does this value live, and how big is it?',
        intro: 'PHP hides memory from you. Rust doesn’t ask you to manage it by hand, but it does show you where things are. Once you can picture this, ownership stops being a list of rules.',
        php: {
            code: `$name = "Website";
$copy = $name;          // looks like a copy
$copy .= " (archived)"; // only now is the text really copied

$task = new Task();
$same = $task;          // not a copy: both see one object`,
            note: 'PHP decides for you: strings and arrays act like copies, and objects are shared. It keeps a counter on each shared value to know when to free it.',
        },
        why: [
            'Rust has no garbage collector and, by default, no counters. So the compiler must know who frees each value, and for that it must know where the value is.',
            'The *stack* is a pile of small boxes, one set for each running function. Every box has a size known when compiling, and they disappear when the function ends.',
            'The *heap* is for anything whose size is only known while running, or that has to be able to grow, like text and lists. Something on the stack must hold the address, and free it.',
            'So a `String` is really three numbers on the stack (address, length, capacity) that own some bytes on the heap. A `Vec` is the same.',
        ],
        diagram: {
            caption: 'What “a string” really is',
            steps: [
                {
                    code: 'let open = 3;',
                    note: 'A number has a fixed size, so it sits directly in its box.',
                    columns: [
                        { title: 'Stack', boxes: [{ name: 'open', value: '3', kind: 'plain' }] },
                        { title: 'Heap', boxes: [] },
                    ],
                },
                {
                    code: 'let name = String::from("Plan");',
                    note: 'The box holds the address, length and capacity. The letters are on the heap, and `name` owns them.',
                    columns: [
                        {
                            title: 'Stack',
                            boxes: [
                                { name: 'open', value: '3', kind: 'plain' },
                                { name: 'name', value: '→ A, length 4, capacity 4', kind: 'owner' },
                            ],
                        },
                        { title: 'Heap', boxes: [{ name: 'A', value: 'P l a n', kind: 'plain' }] },
                    ],
                },
                {
                    code: 'let start: &str = &name[0..2];',
                    note: 'A `&str` is an address and a length. It points into the same letters. Nothing was copied.',
                    columns: [
                        {
                            title: 'Stack',
                            boxes: [
                                { name: 'open', value: '3', kind: 'plain' },
                                { name: 'name', value: '→ A, length 4, capacity 4', kind: 'owner' },
                                { name: 'start', value: '→ A, length 2', kind: 'loan' },
                            ],
                        },
                        { title: 'Heap', boxes: [{ name: 'A', value: 'P l a n', kind: 'plain' }] },
                    ],
                },
                {
                    code: '} // the function ends',
                    note: 'The boxes are removed. `name` owned A, so A is freed. `start` owned nothing, so it frees nothing.',
                    columns: [
                        {
                            title: 'Stack',
                            boxes: [
                                { name: 'open', value: '3', kind: 'gone' },
                                { name: 'name', value: 'freed A', kind: 'gone' },
                                { name: 'start', value: '', kind: 'gone' },
                            ],
                        },
                        { title: 'Heap', boxes: [{ name: 'A', value: 'freed', kind: 'gone' }] },
                    ],
                },
            ],
        },
        parts: [
            {
                title: 'Own it or look at it',
                text: [
                    'Most types come in pairs. One owns its content and can grow. The other is a window onto content that somebody else owns.',
                    'A literal such as `"bug"` is a `&str` too: a window onto text that’s inside the program file itself.',
                    'Rule of thumb: struct fields own (`String`), function arguments look (`&str`), results own when the function made something new.',
                ],
                code: `let owned: String = String::from("Plan"); // owns
let look: &str = &owned;                  // looks

let list: Vec<i64> = vec![1, 2, 3];       // owns
let part: &[i64] = &list[0..2];           // looks`,
            },
            {
                title: 'Freeing has a name: drop',
                text: [
                    'At the closing `}`, every owner there drops what it owns. That’s how files close, locks unlock and database connections return to the pool, without `finally`.',
                    'It happens at a known line, not “some time later”. `drop(value)` does it early.',
                ],
                code: `{
    let guard = hits.lock().unwrap();
    // … only we can use it here
} // guard is dropped: unlocked`,
            },
            {
                title: 'Read-only by default',
                text: [
                    '`let` makes a box you can’t change. `let mut` makes one you can, and that includes growing the String inside it.',
                    'Writing `let name = …` a second time makes a new box with the same name. It’s called *shadowing*, and the type may change.',
                ],
                code: `let mut name = String::from("Plan");
name.push_str(" B");

let hours = "8";                    // text
let hours: i64 = hours.parse()?;    // new box, now a number`,
            },
        ],
        broken: {
            code: `struct Tag { name: String }

let tag = Tag { name: "bug" };`,
            error: `error[E0308]: mismatched types
  |     let tag = Tag { name: "bug" };
  |                           ^^^^^ expected \`String\`, found \`&str\`
help: try using a conversion method
  |     let tag = Tag { name: "bug".to_string() };`,
            meaning:
                'The field wants to own text. `"bug"` is only a look at text inside the program. Rust won’t copy it to the heap behind your back: you have to ask.',
        },
        fixes: [
            {
                title: 'Make owned text',
                code: 'let tag = Tag { name: "bug".to_string() };',
                when: 'Almost always. `"bug".into()` and `String::from("bug")` do the same here.',
            },
            {
                title: 'Let the field look',
                code: "struct Tag { name: &'static str }",
                when: 'Only when every value is a literal in the code, such as a label.',
            },
        ],
        app: [
            {
                path: 'src/models/user.rs',
                anchor: 'pub fn summary(&self) -> UserSummary',
                note: '`id` is a number, so it’s copied. `name` and `email` own heap text, so the copy has to be asked for with `.clone()`.',
            },
            {
                path: 'src/jobs/export_project.rs',
                anchor: 'fn escape(value: &str) -> String',
                note: 'Looks at text, makes new text. The signature alone tells you that.',
            },
            {
                path: 'src/http/handlers/task_attachments.rs',
                anchor: 'let name = match input.file.client_name()',
                lines: 4,
                note: '`client_name()` is a look at the upload. `.to_owned()` gives both arms the same owned type.',
            },
        ],
        recall: [
            {
                question: 'What are the three numbers inside a `String`?',
                answer: 'The address of its bytes on the heap, how many are used (length), and how many fit before it must move to a bigger place (capacity).',
            },
            {
                question: 'Why does `fn shout(text: &str)` accept a `&String`?',
                answer: 'A `&String` can always be turned into a window onto all of its text, and Rust does that conversion for you. The other way round would need a copy, so it doesn’t.',
            },
            {
                question: 'When is a `String` freed?',
                answer: 'When its owner goes out of scope, at the `}`, or when the owner is given a new value. Unless it was moved: then the new owner does it.',
            },
        ],
        practice: [
            'Make new text from a `&str`',
            'Change a borrowed `String`',
            'Bytes or characters?',
            'Fix: owned and borrowed text',
        ],
        change: {
            title: 'Add initials to a user',
            steps: [
                'Write `pub fn initials(&self) -> String` next to `avatar_url`: “Peter Emad” gives “PE”. Use `split_whitespace`, `chars().next()` and `collect`.',
                'Why must this return `String`, when `name` is already there to look at? Because the letters “PE” don’t exist next to each other anywhere yet.',
                'Add a small test under `tests/`, then run `cargo test initials`.',
            ],
            path: 'src/models/user.rs',
        },
        concepts: ['text'],
        book: book('ch08-02-strings', 'Rust Book 8.2: Strings'),
    },
    {
        id: 'ownership',
        title: outline.ownership,
        question: 'Who owns this, who may change it, and who is only looking?',
        intro: 'This is the one really new idea, and everything else in Rust leans on it. There are three rules. Every confusing compiler message is one of them.',
        php: {
            code: `function archive(Task $task): void {
    $task->title .= " (archived)";
}

archive($task);
echo $task->title; // changed, and nothing here warned you`,
            note: 'In PHP you pass an object and hope. The function may keep it, change it or only read it, and the call looks the same each time.',
        },
        why: [
            'Rule 1: every value has exactly one owner. Passing it without `&` *moves* it to a new owner.',
            'Rule 2: when the owner goes away, the value is freed. Once, because there’s only one owner.',
            'Rule 3: at any moment you can have many readers (`&`) or one writer (`&mut`), never both.',
            'The gain isn’t only memory. A function’s signature now says whether it keeps, changes or only reads what you give it, and the compiler holds it to that.',
        ],
        diagram: {
            caption: 'Lend, move, clone',
            steps: [
                {
                    code: 'let task = String::from("Plan");',
                    note: '`task` owns the text.',
                    columns: [
                        { title: 'Stack', boxes: [{ name: 'task', value: '→ A', kind: 'owner' }] },
                        { title: 'Heap', boxes: [{ name: 'A', value: 'P l a n', kind: 'plain' }] },
                    ],
                },
                {
                    code: 'let reader = &task;',
                    note: 'A loan. `reader` points at `task`, and `task` still owns the text.',
                    columns: [
                        {
                            title: 'Stack',
                            boxes: [
                                { name: 'task', value: '→ A', kind: 'owner' },
                                { name: 'reader', value: '→ task', kind: 'loan' },
                            ],
                        },
                        { title: 'Heap', boxes: [{ name: 'A', value: 'P l a n', kind: 'plain' }] },
                    ],
                },
                {
                    code: 'let next = task;',
                    note: 'A move. The address is copied into `next`, and `task` is closed. If both were owners, A would be freed twice. `reader` pointed at `task`, so it can’t be used any more either.',
                    columns: [
                        {
                            title: 'Stack',
                            boxes: [
                                { name: 'task', value: 'moved', kind: 'gone' },
                                { name: 'reader', value: 'ended', kind: 'gone' },
                                { name: 'next', value: '→ A', kind: 'owner' },
                            ],
                        },
                        { title: 'Heap', boxes: [{ name: 'A', value: 'P l a n', kind: 'plain' }] },
                    ],
                },
                {
                    code: 'let copy = next.clone();',
                    note: 'A clone. New bytes on the heap, with their own owner. Changing one doesn’t change the other.',
                    columns: [
                        {
                            title: 'Stack',
                            boxes: [
                                { name: 'task', value: 'moved', kind: 'gone' },
                                { name: 'next', value: '→ A', kind: 'owner' },
                                { name: 'copy', value: '→ B', kind: 'owner' },
                            ],
                        },
                        {
                            title: 'Heap',
                            boxes: [
                                { name: 'A', value: 'P l a n', kind: 'plain' },
                                { name: 'B', value: 'P l a n', kind: 'plain' },
                            ],
                        },
                    ],
                },
            ],
        },
        parts: [
            {
                title: 'Read the signature as a contract',
                text: [
                    'These three functions promise different things. You know it before reading a single line inside.',
                    'The call shows it too: `&mut task` at the call means “this may change it”.',
                ],
                code: `fn read(task: &Task)          // looks, gives it back
fn rename(task: &mut Task)    // changes it, gives it back
fn archive(task: Task)        // keeps it: you can't use it again

read(&task);
rename(&mut task);
archive(task);`,
            },
            {
                title: 'Copy types don’t move',
                text: [
                    'Numbers, `bool`, `char`, and small enums marked `Copy` are copied instead, because copying their few bytes is all there is to do.',
                    'A type that owns heap memory can’t be `Copy`. Otherwise two owners would free the same bytes.',
                ],
                code: `let id = 7;
let same = id;
println!("{id} {same}"); // both work`,
            },
            {
                title: 'Why one writer or many readers?',
                text: [
                    'Adding to a full list moves all of it to a bigger place. Anyone still looking at the old place would read freed memory.',
                    'In PHP, changing an array while you loop over it is confusing. In C it’s a security hole. In Rust it doesn’t compile.',
                    'A loan ends after its last use, not at the `}`. Moving one line up is often the whole fix.',
                ],
                code: `let first = &tasks[0];
println!("{first}");  // last use: the loan ends here
tasks.push(task);     // fine`,
            },
            {
                title: 'Taking one piece out',
                text: [
                    'You can move a field out of a struct you own: `project.name`. After that, the whole struct can’t be used, but its other fields can.',
                    'You can’t move out of something you only borrowed. Look at it with `as_ref()`, swap it with `take()` or `replace()`, or clone it.',
                ],
                code: `let mut queued: Option<Task> = Some(task);
let next = queued.take(); // we own it; queued is now None`,
            },
        ],
        broken: {
            code: `fn archive(name: String) {
    println!("Archived {name}");
}

let name = String::from("Website");
archive(name);
println!("{name}");`,
            error: `error[E0382]: borrow of moved value: \`name\`
  |     let name = String::from("Website");
  |         ---- move occurs because \`name\` has type \`String\`, which does not implement the \`Copy\` trait
  |     archive(name);
  |             ---- value moved here
  |     println!("{name}");
  |                ^^^^ value borrowed here after move
note: consider changing this parameter type in function \`archive\` to borrow instead`,
            meaning:
                '`archive` took the text and freed it at its `}`. Read the message in order: where it was moved, where it was used again, and what to change.',
        },
        fixes: [
            {
                title: 'Lend it',
                code: 'fn archive(name: &str) { … }\narchive(&name);',
                when: 'The function only reads. Try this first.',
            },
            {
                title: 'Give it back',
                code: 'fn archive(name: String) -> String { … }\nlet name = archive(name);',
                when: 'It turns the value into a new version. `actions::tasks::complete` does this.',
            },
            {
                title: 'Clone it',
                code: 'archive(name.clone());',
                when: 'Both sides really need their own. If you can’t say why, lend it instead.',
            },
        ],
        app: [
            {
                path: 'src/actions/tasks.rs',
                anchor: 'pub async fn complete(mut task: Task',
                note: 'Takes the task and returns the new one, so nobody can keep using the outdated version. The actor is only lent.',
            },
            {
                path: 'src/models/user.rs',
                anchor: 'pub fn avatar_url(&self)',
                note: '`self` is borrowed, so the path can’t be moved out. `as_ref()` looks inside the Option.',
            },
            {
                path: 'src/models/task.rs',
                anchor: 'pub async fn reviewers',
                note: 'The query’s result is ours, so `into_iter()` gives the members away: `filter` gets a loan, then `map` moves `member.model` out.',
            },
        ],
        recall: [
            {
                question: 'Say the three rules without looking.',
                answer: 'One owner. Freed when the owner goes away. Many readers or one writer.',
            },
            {
                question: 'What’s the difference between a move and a clone on the heap?',
                answer: 'A move changes nothing there: a new owner gets the same address. A clone makes new bytes.',
            },
            {
                question: '`iter()`, `iter_mut()`, `into_iter()` on a `Vec`: what does each give you?',
                answer: '`&item`, `&mut item`, and `item`. The same three contracts again: look, change, own.',
            },
        ],
        practice: [
            'Borrow a list to count',
            'Change through `&mut`',
            'Move titles out without cloning',
            'Take the first task',
            'Fix: a moved value, and a reader blocking a writer',
        ],
        change: {
            title: 'Break the contract, then restore it',
            steps: [
                'In `reopen`, change `mut task: Task` to `task: &Task`. Before you run `cargo check`, guess which lines fail.',
                'Both messages say “mismatched types”: one place has a loan where an owned task is needed, the other the opposite. Say which is which, and why the function could have changed and returned the task only because it owned it.',
                'Undo it with `git restore src/actions/tasks.rs`. Say in one sentence why the function takes ownership.',
            ],
            path: 'src/actions/tasks.rs',
        },
        concepts: ['move', 'borrow', 'clone'],
        book: book('ch04-00-understanding-ownership', 'Rust Book 4: Ownership'),
    },
    {
        id: 'lifetimes',
        title: outline.lifetimes,
        question: 'Whose data is this loan looking at, and will it still be there?',
        intro: 'Lifetimes scare people because of how they look. A lifetime doesn’t do anything while the program runs. It’s a name that lets a signature say “this result looks into that argument”.',
        php: {
            code: `function longer(string $a, string $b): string {
    return strlen($b) > strlen($a) ? $b : $a;
}`,
            note: 'PHP keeps a value alive as long as anyone has it, so nobody asks where the result came from.',
        },
        why: [
            'A reference is an address. If the owner is freed first, the address points at garbage. The compiler’s job is to make that impossible.',
            'Inside one function it can see everything. Between functions it reads only the signature, so the signature must say where a returned loan comes from.',
            "`'a` is that name. `fn longer<'a>(a: &'a str, b: &'a str) -> &'a str` reads: “the result is valid only while both `a` and `b` are”.",
            'You’re not choosing how long something lives. You’re describing how loans are connected, and the compiler checks that it’s true.',
        ],
        diagram: {
            caption: 'A loan must end before its owner does',
            steps: [
                {
                    code: 'let result;',
                    note: 'An empty box, waiting for a loan.',
                    columns: [
                        { title: 'Outer block', boxes: [{ name: 'result', value: 'not set', kind: 'plain' }] },
                        { title: 'Inner block', boxes: [] },
                    ],
                },
                {
                    code: '{ let body = String::from("Plan");',
                    note: 'The owner lives in the inner block.',
                    columns: [
                        { title: 'Outer block', boxes: [{ name: 'result', value: 'not set', kind: 'plain' }] },
                        { title: 'Inner block', boxes: [{ name: 'body', value: '"Plan"', kind: 'owner' }] },
                    ],
                },
                {
                    code: 'result = first_line(&body);',
                    note: 'The signature says the result looks into `body`. So far, so good.',
                    columns: [
                        { title: 'Outer block', boxes: [{ name: 'result', value: '→ body', kind: 'loan' }] },
                        { title: 'Inner block', boxes: [{ name: 'body', value: '"Plan"', kind: 'owner' }] },
                    ],
                },
                {
                    code: '} // body is dropped',
                    note: 'The owner is gone. Using `result` after this is the error: “`body` does not live long enough”.',
                    columns: [
                        { title: 'Outer block', boxes: [{ name: 'result', value: '→ nothing', kind: 'gone' }] },
                        { title: 'Inner block', boxes: [{ name: 'body', value: 'freed', kind: 'gone' }] },
                    ],
                },
            ],
        },
        parts: [
            {
                title: 'Why you rarely see them',
                text: [
                    'The compiler fills them in. With one borrowed argument, the result must come from it. With `&self`, the result is assumed to come from `self`.',
                    'You write one only when there’s more than one possible source.',
                ],
                code: `fn first_line(text: &str) -> &str
// is short for
fn first_line<'a>(text: &'a str) -> &'a str`,
            },
            {
                title: 'In a struct',
                text: [
                    "`struct Field<'a> { value: &'a Value }` means: this struct holds a loan, so it can’t outlive what it looks at.",
                    "`Field<'_>` means: there’s a lifetime here, and the compiler can work it out.",
                    'When you design a struct, own your fields. Hold loans only in short-lived helpers.',
                ],
                code: `struct Excerpt<'a> {
    text: &'a str, // looks into someone else's text
}`,
            },
            {
                title: "'static has two meanings",
                text: [
                    "`&'static str` is a loan that’s valid until the program ends: literals.",
                    "`T: 'static` as a bound means “holds no short loans”. A `String` passes: it owns its text and can be kept as long as you want.",
                    'Background tasks and threads need the second one, because nobody knows when they end.',
                ],
                code: `fn label(self) -> &'static str { "an owner" }

tokio::spawn(async move { send(name).await }); // owns name`,
            },
        ],
        broken: {
            code: `fn longer(a: &str, b: &str) -> &str {
    if b.len() > a.len() { b } else { a }
}`,
            error: `error[E0106]: missing lifetime specifier
  | fn longer(a: &str, b: &str) -> &str {
  |              ----     ----     ^ expected named lifetime parameter
  = help: this function's return type contains a borrowed value, but the signature
          does not say whether it is borrowed from \`a\` or \`b\``,
            meaning: 'The result could look into either argument. The caller needs to know which ones to keep alive.',
        },
        fixes: [
            {
                title: 'Connect them',
                code: "fn longer<'a>(a: &'a str, b: &'a str) -> &'a str",
                when: 'The result really is a part of an argument.',
            },
            {
                title: 'Return owned text',
                code: 'fn slug(title: &str) -> String',
                when: 'The function makes something new. No lifetime can help you return a loan of your own local variable.',
            },
        ],
        app: [
            {
                path: 'src/models/project.rs',
                anchor: "pub fn label(self) -> &'static str",
                note: 'Every result is a literal, so it’s valid for ever and nothing is allocated.',
            },
            {
                path: 'src/support/rules.rs',
                anchor: 'impl ValidationRule for AttachmentFile',
                note: "`Field<'_>` holds a loan of the submitted value. The rule looks, then lets go.",
            },
            {
                path: 'src/http/handlers/task_attachments.rs',
                anchor: 'let path = attachment.path.clone();',
                lines: 6,
                note: 'The background task may outlive this function, so it can’t look into `attachment`. It gets its own copy.',
            },
        ],
        recall: [
            {
                question: "Does `'a` keep a value alive longer?",
                answer: 'No. It only describes how loans are connected. Only an owner keeps a value alive.',
            },
            {
                question: 'Why can’t a function return `&slug` when `slug` is its own variable?',
                answer: '`slug` is freed at the function’s `}`. The caller would get the address of freed memory. Return the `String`: that moves it out.',
            },
            {
                question: "Is a `String` `'static`?",
                answer: "It satisfies the bound `T: 'static`, because it holds no loans. That doesn’t mean it lives until the program ends.",
            },
        ],
        practice: [
            'Return a view of one argument',
            'Connect two arguments',
            'A struct that borrows',
            'Fix: a lifetime or an owned result?',
        ],
        change: {
            title: 'Add an excerpt that copies nothing',
            steps: [
                'Add `pub fn excerpt(&self) -> &str` to `Task`: the first line of `body`. No lifetime to write, because of `&self`.',
                'Now try to change it to the first line in upper case. Why must the return type change?',
                'Test the first version with a body of two lines, then run `cargo test excerpt`.',
            ],
            path: 'src/models/task.rs',
        },
        concepts: ['lifetime'],
        book: book('ch10-03-lifetime-syntax', 'Rust Book 10.3: Lifetimes'),
    },
    {
        id: 'types',
        title: outline.types,
        question: 'Can this type hold a value that makes no sense?',
        intro: 'In PHP you check values again and again. In Rust you try to build types where the wrong value can’t be written. The compiler then does the checking, in every place, for ever.',
        php: {
            code: `class Export {
    public string $state;     // "writing"? "Writing"? "wrting"?
    public ?int $percent;     // only while writing
    public ?string $path;     // only when done
    public ?string $reason;   // only when failed
}`,
            note: 'This class can be “done” with no path and a failure reason. Every reader has to remember which fields go together.',
        },
        why: [
            'An enum variant can carry data. So the state and the data that belongs to it are one value: no path without “done”.',
            'A struct is *this and that*. An enum is *this or that*. Most design is choosing between the two.',
            '`match` must cover everything. Add a state later and the compiler lists every place that has to decide.',
            'There’s no null. Where a value may be missing, the type says `Option`, and you have to look inside before using it.',
        ],
        diagram: {
            caption: 'How many values can each design hold?',
            steps: [
                {
                    code: 'struct Export { state: String, percent: Option<u8>, path: Option<String> }',
                    note: 'Any text, with or without a percent, with or without a path. Nearly all combinations are nonsense.',
                    columns: [
                        {
                            title: 'Makes sense',
                            boxes: [
                                { name: '"writing"', value: 'percent 40, no path', kind: 'owner' },
                                { name: '"done"', value: 'no percent, a path', kind: 'owner' },
                            ],
                        },
                        {
                            title: 'Also allowed',
                            boxes: [
                                { name: '"done"', value: 'no path', kind: 'gone' },
                                { name: '"writing"', value: 'no percent, a path', kind: 'gone' },
                                { name: '"wrting"', value: 'a typo', kind: 'gone' },
                            ],
                        },
                    ],
                },
                {
                    code: 'enum Export { Writing { percent: u8 }, Done { path: String } }',
                    note: 'Nothing else can be written. The checks you’d have scattered around are gone.',
                    columns: [
                        {
                            title: 'Makes sense',
                            boxes: [
                                { name: 'Writing', value: 'percent 40', kind: 'owner' },
                                { name: 'Done', value: 'a path', kind: 'owner' },
                            ],
                        },
                        { title: 'Also allowed', boxes: [{ name: 'Writing', value: 'percent 200', kind: 'gone' }] },
                    ],
                },
                {
                    code: 'enum Export { Writing { percent: Percent }, Done { path: String } }',
                    note: '`Percent::new` refuses 200, and the field is private, so a `Percent` that exists is a valid one.',
                    columns: [
                        {
                            title: 'Makes sense',
                            boxes: [
                                { name: 'Writing', value: 'Percent 40', kind: 'owner' },
                                { name: 'Done', value: 'a path', kind: 'owner' },
                            ],
                        },
                        { title: 'Also allowed', boxes: [] },
                    ],
                },
            ],
        },
        parts: [
            {
                title: 'Patterns take values apart',
                text: [
                    'A pattern asks “does it look like this?” and names the pieces in one step. It works in `match`, `if let`, `let … else` and function arguments.',
                    '`|` means or, `if` after a pattern adds a condition, `..` ignores the other fields.',
                ],
                code: `match export {
    Export::Writing { percent } if percent > 90 => "Nearly there".to_string(),
    Export::Writing { percent } => format!("{percent}%"),
    Export::Done { path } => path,
}`,
            },
            {
                title: 'Parse, don’t validate',
                text: [
                    'Checking returns yes or no, and the next function has to trust it. Parsing returns a *type* that’s the proof.',
                    'In this app `Valid<NewTask>` is that proof: a handler that has one can’t have invalid input.',
                    'A struct with one private field around a number or text is called a *newtype*: `struct UserId(i64)`. Now a user id can’t be passed as a task id.',
                ],
                code: `pub struct Percent(u8); // the field is private

impl Percent {
    pub fn new(value: u8) -> Option<Self> {
        (value <= 100).then_some(Self(value))
    }
}`,
            },
            {
                title: 'Private means private to the module',
                text: [
                    'Not to the type, as in PHP. Code in the same file, and in modules inside it, can reach private fields.',
                    'So a small module is how you protect a rule.',
                ],
            },
        ],
        broken: {
            code: `enum Role { Owner, Viewer, Guest } // Guest is new

fn can_edit(role: Role) -> bool {
    match role {
        Role::Owner => true,
        Role::Viewer => false,
    }
}`,
            error: `error[E0004]: non-exhaustive patterns: \`Role::Guest\` not covered
  |     match role {
  |           ^^^^ pattern \`Role::Guest\` not covered`,
            meaning:
                'This error is a gift: the compiler found a decision nobody has made. With `_ => true`, guests would have been able to edit and nothing would have told you.',
        },
        fixes: [
            {
                title: 'Decide',
                code: 'Role::Viewer | Role::Guest => false,',
                when: 'Permissions, money, states: anything that matters.',
            },
            {
                title: 'Say “anything else”',
                code: '_ => false,',
                when: 'The rest really is the same, and the safe answer is the fallback.',
            },
        ],
        app: [
            {
                path: 'src/actions/export_progress.rs',
                anchor: 'pub enum ExportProgress',
                note: '`percent` exists only while writing.',
            },
            {
                path: 'src/models/task.rs',
                anchor: 'pub async fn update(user: &User, task: &Task)',
                note: 'A role that may be missing, a condition on one case, and an answer for each.',
            },
            {
                path: 'src/http/handlers/project_tasks.rs',
                anchor: 'pub struct NewTask',
                note: 'Holding a `Valid<NewTask>` proves that these rules passed.',
            },
        ],
        recall: [
            {
                question: 'When do you use a struct, and when an enum?',
                answer: 'A struct when all the parts exist at once (and). An enum when exactly one of several is true (or).',
            },
            {
                question: 'Why can a `_` arm in a policy be dangerous?',
                answer: 'A case added later takes that arm in silence. Without it, the code won’t compile until someone decides.',
            },
            {
                question: 'What does `(value <= 100).then_some(x)` give?',
                answer: '`Some(x)` when the condition is true, `None` when it isn’t.',
            },
        ],
        practice: [
            'Match every state',
            'Data from one state',
            'A number that’s always valid',
            'Compare ids that may be missing',
            'Fix: the decision nobody made',
        ],
        change: {
            title: 'Add a role and watch the compiler',
            steps: [
                'Add `Guest` to `MemberRole` and run `cargo check`. Fix each place it lists.',
                'Now search for `_ =>` in `src/models/task.rs`. Which policies decided about guests without telling you? Are they right?',
                'Undo your edits. `git diff src` shows them all.',
            ],
            path: 'src/models/project.rs',
        },
        concepts: ['enum', 'option', 'extractor'],
        book: book('ch06-00-enums', 'Rust Book 6: Enums and patterns'),
    },
    {
        id: 'errors',
        title: outline.errors,
        question: 'Where can this function stop, and who hears about it?',
        intro: 'An exception is a hidden second exit. Rust has only one exit: the return value. A failure is returned like everything else, so you can see it in the signature and in every line that can fail.',
        php: {
            code: `try {
    $task = Task::findOrFail($id);
    $mailer->send($task);      // does it throw? which ones?
} catch (Exception $e) {
    report($e);
}`,
            note: 'Nothing in `send` tells you that it can throw. You find out from the docs, or from production.',
        },
        why: [
            '`Result<T, E>` is an ordinary enum: `Ok(T)` or `Err(E)`. You already know how to use it: `match`.',
            '`?` is only a short `match`: take the value out of `Ok`, or return the `Err` from this function now.',
            'On the way out, `?` calls `From::from` on the error. That’s how many kinds of error become one `laravel::Error`.',
            'A panic is different: it means “this is a bug”. It stops the current work. Expected failures should never be one.',
        ],
        diagram: {
            caption: 'An error travelling up through `?`',
            steps: [
                {
                    code: 'let hours = text.parse::<i64>()?;',
                    note: 'The text is “abc”, so `parse` returns an `Err`.',
                    columns: [
                        {
                            title: 'parse_hours',
                            boxes: [{ name: 'parse', value: 'Err(ParseIntError)', kind: 'gone' }],
                        },
                        { title: 'store (the handler)', boxes: [{ name: 'waiting', value: '…', kind: 'plain' }] },
                        { title: 'Framework', boxes: [{ name: 'waiting', value: '…', kind: 'plain' }] },
                    ],
                },
                {
                    code: 'From::from(error)',
                    note: '`?` converts it to this function’s error type, then returns. The lines below don’t run.',
                    columns: [
                        {
                            title: 'parse_hours',
                            boxes: [{ name: 'returns', value: 'Err(TaskError::BadNumber)', kind: 'gone' }],
                        },
                        { title: 'store (the handler)', boxes: [{ name: 'waiting', value: '…', kind: 'plain' }] },
                        { title: 'Framework', boxes: [{ name: 'waiting', value: '…', kind: 'plain' }] },
                    ],
                },
                {
                    code: 'parse_hours(&input.hours)?',
                    note: 'The caller has a `?` too, so it becomes a `laravel::Error` and leaves the handler.',
                    columns: [
                        { title: 'parse_hours', boxes: [{ name: 'finished', value: '', kind: 'gone' }] },
                        {
                            title: 'store (the handler)',
                            boxes: [{ name: 'returns', value: 'Err(laravel::Error)', kind: 'gone' }],
                        },
                        { title: 'Framework', boxes: [{ name: 'waiting', value: '…', kind: 'plain' }] },
                    ],
                },
                {
                    code: 'with_errors(…)',
                    note: 'The framework turns it into a response: the status registered for this error, or 500.',
                    columns: [
                        { title: 'parse_hours', boxes: [{ name: 'finished', value: '', kind: 'gone' }] },
                        { title: 'store (the handler)', boxes: [{ name: 'finished', value: '', kind: 'gone' }] },
                        { title: 'Framework', boxes: [{ name: 'response', value: 'an HTTP status', kind: 'owner' }] },
                    ],
                },
            ],
        },
        parts: [
            {
                title: 'What ? really does',
                text: ['These two are the same. Read `?` as “or leave with the error”.'],
                code: `let hours = text.parse::<i64>()?;

let hours = match text.parse::<i64>() {
    Ok(hours) => hours,
    Err(error) => return Err(From::from(error)),
};`,
            },
            {
                title: 'Your own error',
                text: [
                    'An enum or struct with one case for each thing that can go wrong. The caller can `match` on it, which is impossible with a text message.',
                    '`thiserror` writes the boring part: the message, and `From` for a wrapped error marked `#[from]`.',
                ],
                code: `#[derive(Debug, thiserror::Error)]
enum ImportError {
    #[error("line {line} is empty")]
    Empty { line: usize },
    #[error("not a number")]
    BadNumber(#[from] std::num::ParseIntError), // ? now works
}`,
            },
            {
                title: 'Choose what to do with a failure',
                text: [
                    '`?` pass it up. `match` react to it. `unwrap_or(x)` use a fallback. `.ok()` turn it into an Option and forget why.',
                    '`.unwrap()` and `.expect("…")` panic. They’re fine in tests and for things that can’t happen.',
                    '`let _ =` throws the result away. In review, every one needs a reason.',
                ],
                code: `let hours = parse_hours(text).unwrap_or(0);   // is 0 right, or hiding something?
let user = find(id).await?.ok_or(NotFound)?;  // Option → Result`,
            },
            {
                title: 'Two failures at once',
                text: [
                    '`Result<Result<T, Refused>, Error>` separates “the cache is down” from “you tried too often”. `??` passes both up. One `?` lets you handle the refusal yourself.',
                ],
                code: `rate_limit::check(&key, limit).await??;`,
            },
        ],
        broken: {
            code: `fn double(text: &str) -> i64 {
    let number: i64 = text.parse()?;
    number * 2
}`,
            error: `error[E0277]: the \`?\` operator can only be used in a function that returns
              \`Result\` or \`Option\`
  | fn double(text: &str) -> i64 {
  | ---------------------------- this function should return \`Result\` or \`Option\` to accept \`?\`
  |     let number: i64 = text.parse()?;
  |                                   ^ cannot use the \`?\` operator in a function that returns \`i64\``,
            meaning:
                '`?` needs a way out. This function promised to always return a number, so it can’t return an error.',
        },
        fixes: [
            {
                title: 'Admit it can fail',
                code: 'fn double(text: &str) -> Result<i64, ParseIntError> {\n    Ok(text.parse::<i64>()? * 2)\n}',
                when: 'The caller should know. This is the usual answer.',
            },
            {
                title: 'Handle it here',
                code: 'let number: i64 = text.parse().unwrap_or(0);',
                when: 'There’s a fallback that’s really correct.',
            },
        ],
        app: [
            {
                path: 'src/support/errors.rs',
                anchor: 'pub struct ProjectArchived',
                note: 'A domain error: a type with the data its message needs.',
            },
            {
                path: 'src/app.rs',
                anchor: '.status::<ProjectArchived>(423)',
                lines: 12,
                note: 'One place decides what that error looks like to the browser and to the API.',
            },
            {
                path: 'src/http/handlers/auth/session.rs',
                anchor: 'pub async fn store(auth: Auth<User>',
                note: 'Both styles: `?` passes up, and `if let Err` does something first. Count the exits.',
            },
        ],
        recall: [
            {
                question: 'What two things does `?` do with an `Err`?',
                answer: 'It converts the error with `From::from`, then returns it from the function.',
            },
            {
                question: 'When is a panic right?',
                answer: 'When going on would mean the program itself is wrong: a bug, not a bad input or a server that’s down.',
            },
            {
                question: 'Three lines save to the database, each with `?`. The second fails. What’s saved?',
                answer: 'The first one, unless they’re in a transaction. `?` leaves; it doesn’t undo.',
            },
        ],
        practice: [
            'Write the `From` that `?` uses',
            'One error for each failure',
            'Stop at the first error',
            'Skip errors on purpose',
            'Fix: functions with no way out',
        ],
        change: {
            title: 'Add a domain error',
            steps: [
                'Add `TooManyOpenTasks { limit: u64 }` next to `ProjectArchived`, and re-export it from `src/support/mod.rs` the same way.',
                'Return it from `store` in `project_tasks.rs` when the project has 500 open tasks.',
                'Register its status in `src/app.rs` with `.status::<TooManyOpenTasks>(409)`. Write the test first; the one for archived projects in `tests/projects.rs` shows how.',
            ],
            path: 'src/support/errors.rs',
        },
        concepts: ['result', 'from'],
        book: book('ch09-00-error-handling', 'Rust Book 9: Error handling'),
    },
    {
        id: 'traits',
        title: outline.traits,
        question: 'What can this type do, and is it chosen while compiling or while running?',
        intro: 'There’s no `extends`. Types don’t get behaviour from a parent: they promise abilities, one trait at a time. Functions then ask for an ability instead of a class.',
        php: {
            code: `abstract class Notifier {
    abstract public function channel(): string;

    public function format(string $text): string {
        return "[{$this->channel()}] {$text}";
    }
}

class Email extends Notifier { … }`,
            note: 'In PHP the parent gives you data and behaviour together, you only get one parent, and you can’t add an interface to a class you didn’t write.',
        },
        why: [
            'A trait is a list of abilities. Any type can promise it, including types you didn’t write: `impl ReceivesMail for User`.',
            'One of the two must be yours, the trait or the type. That’s the *orphan rule*: it stops two libraries from giving the same type two different answers.',
            '*Generic* (`impl Trait`, `<T: Trait>`): the compiler makes one copy of the function for each type. Nothing is looked up while running, so it’s as fast as writing it by hand.',
            '*Dynamic* (`dyn Trait`): one function, and the real type is looked up while running. Needed when it isn’t known yet, or when different types share a list.',
        ],
        diagram: {
            caption: 'Two ways to call a trait method',
            steps: [
                {
                    code: 'fn notify(n: &impl Notifier)',
                    note: 'Generic. The compiler writes a separate version for each type you call it with.',
                    columns: [
                        {
                            title: 'You wrote',
                            boxes: [{ name: 'notify', value: 'for any Notifier', kind: 'plain' }],
                        },
                        {
                            title: 'The program has',
                            boxes: [
                                { name: 'notify for Email', value: 'calls Email::format', kind: 'owner' },
                                { name: 'notify for Sms', value: 'calls Sms::format', kind: 'owner' },
                            ],
                        },
                    ],
                },
                {
                    code: 'fn notify(n: &dyn Notifier)',
                    note: 'Dynamic. One version. The reference carries two addresses: the value, and a table of its methods.',
                    columns: [
                        {
                            title: 'You wrote',
                            boxes: [{ name: 'notify', value: 'for any Notifier', kind: 'plain' }],
                        },
                        {
                            title: 'The program has',
                            boxes: [
                                { name: 'notify', value: 'looks up format', kind: 'owner' },
                                { name: 'n', value: '→ the value', kind: 'loan' },
                                { name: 'n', value: '→ table of Sms methods', kind: 'loan' },
                            ],
                        },
                    ],
                },
                {
                    code: 'Vec<Box<dyn Notifier>>',
                    note: 'Types have different sizes, so a list can’t hold them side by side. `Box` puts each on the heap, and the list holds pointers of one size.',
                    columns: [
                        {
                            title: 'The list',
                            boxes: [
                                { name: '0', value: '→ A + Email table', kind: 'owner' },
                                { name: '1', value: '→ B + Sms table', kind: 'owner' },
                            ],
                        },
                        {
                            title: 'Heap',
                            boxes: [
                                { name: 'A', value: 'Email', kind: 'plain' },
                                { name: 'B', value: 'Sms { sender }', kind: 'plain' },
                            ],
                        },
                    ],
                },
            ],
        },
        parts: [
            {
                title: 'Three places you see impl',
                text: [
                    '`impl Task { … }`: functions of the type itself.',
                    '`impl Searchable for Task { … }`: Task keeps a promise.',
                    '`impl Into<String>` as an argument: “anything that can become a String”. The caller may pass `"text"` or a `String`.',
                    '`-> impl Mailable` as a result: “one type that does this; I won’t say its name”.',
                ],
                code: `fn new(title: impl Into<String>) -> Self {
    Self { title: title.into() }
}`,
            },
            {
                title: 'Bounds say what you need',
                text: [
                    'Inside a generic function you may only use what the bounds promise. That’s why its body can’t surprise a caller.',
                    '`where` is the same thing written below the signature, for when it gets long.',
                ],
                code: `fn largest<T: PartialOrd + Copy>(items: &[T]) -> Option<T>

fn largest<T>(items: &[T]) -> Option<T>
where
    T: PartialOrd + Copy,`,
            },
            {
                title: 'Standard traits you meet every day',
                text: [
                    '`Debug` and `Display` print. `Clone` and `Copy` duplicate. `PartialEq` and `PartialOrd` compare. `Default` fills in.',
                    '`From` converts: write `impl From<A> for B`, and both `B::from(a)` and `a.into()` work.',
                    '`Iterator` makes `for` and all the chains work. `Deref` is why a wrapper such as `Box<T>` or `Arc<T>` can be used like the value inside.',
                ],
            },
            {
                title: 'Choosing',
                text: [
                    'Start with a plain type. Use a generic when two types really need it. Use `dyn` when the type is chosen while running, or for a service you replace in tests.',
                    'If the set of types is fixed and yours, an enum is usually simpler than `dyn`.',
                ],
            },
        ],
        broken: {
            code: `fn join<T>(items: &[T]) -> String {
    items.iter().map(|item| item.to_string()).collect()
}`,
            error: `error[E0599]: the method \`to_string\` exists for reference \`&T\`, but its trait
              bounds were not satisfied
  |     items.iter().map(|item| item.to_string()).collect()
  |                                  ^^^^^^^^^ method cannot be called on \`&T\`
  = note: the following trait bounds were not satisfied:
          \`T: std::fmt::Display\``,
            meaning:
                '`T` is any type at all, and not every type can be turned into text. The function uses an ability it never asked for.',
        },
        fixes: [
            {
                title: 'Ask for the ability',
                code: 'fn join<T: Display>(items: &[T]) -> String',
                when: 'Several types will be used.',
            },
            {
                title: 'Use a plain type',
                code: 'fn join(items: &[String]) -> String',
                when: 'Only one type is ever used. Simpler to read.',
            },
        ],
        app: [
            {
                path: 'src/services/file_scanner.rs',
                anchor: 'pub trait FileScanner: Send + Sync',
                note: 'The promise. `: Send + Sync` means that whoever keeps it must also be safe to share between threads.',
            },
            {
                path: 'src/http/handlers/task_attachments.rs',
                anchor: 'pub async fn store(',
                lines: 10,
                note: '`Inject<dyn FileScanner>`: the handler knows the promise, not the type.',
            },
            {
                path: 'src/models/user.rs',
                anchor: 'impl From<&User> for Address',
                note: 'Address is the framework’s type, User is ours, so the orphan rule allows it. `self.into()` below uses it.',
            },
            {
                path: 'src/models/activity.rs',
                anchor: 'pub async fn record_for_task',
                note: '`impl Into<String>` lets callers pass a literal or a `format!`.',
            },
        ],
        recall: [
            {
                question: '`impl Trait` or `dyn Trait`: when is the type chosen?',
                answer: '`impl`: while compiling, one copy per type. `dyn`: while running, through a table of methods.',
            },
            {
                question: 'Why `Box<dyn Trait>` and not just `dyn Trait` in a list?',
                answer: 'The types behind it have different sizes. A Box is a pointer, so every item is the same size.',
            },
            {
                question: 'Can you write `impl Display for Vec<Task>`?',
                answer: 'No. Neither the trait nor `Vec` is yours. Wrap it: `struct TaskList(Vec<Task>)`.',
            },
        ],
        practice: [
            'A default method',
            'Replace the default',
            'Generic call',
            'A list of different types',
            'A bound that does the work',
            'Fix: a bound, a derive and a Box',
        ],
        change: {
            title: 'Swap the scanner',
            steps: [
                'In `file_scanner.rs`, write a second type, `RefuseEverything`, whose `is_safe` returns `Ok(false)`. The compiler tells you what’s missing.',
                'Register it instead: change the function under `#[singleton(as = dyn FileScanner)]`. No handler changes.',
                'Run `cargo test` and see which upload tests fail. Undo it with `git restore src/services/file_scanner.rs`.',
            ],
            path: 'src/services/file_scanner.rs',
        },
        concepts: ['generics', 'trait', 'dyn', 'derive'],
        book: book('ch10-00-generics', 'Rust Book 10: Generics and traits'),
    },
    {
        id: 'async',
        title: outline.async,
        question: 'What else is running now, and can it see this?',
        intro: 'PHP starts clean for each request. Your Rust app is one program serving everyone at once. That’s why it’s fast, and why `move`, `Send` and `Arc` are everywhere.',
        php: {
            code: `class Counter {
    public static int $hits = 0; // starts at 0 on every request
}

Counter::$hits++;
$user = User::find(1);  // this worker waits, doing nothing
$posts = Post::all();   // then waits again`,
            note: 'One request, one process, one thing at a time. Nothing to protect, and nothing to share.',
        },
        why: [
            'Calling an async function doesn’t run it. It gives you a *future*: a plan, stored as a value. `.await` runs the plan.',
            'At each `.await` that has to wait, your function steps aside, and the thread works on another request. It may continue later on a different thread.',
            'So everything your function holds across an `.await` must be safe to carry to another thread: that’s `Send`. The compiler checks it.',
            'Ownership does the rest. Two tasks can’t change one value, for the same reason two variables can’t: one writer or many readers.',
        ],
        diagram: {
            caption: 'One thread, two requests',
            steps: [
                {
                    code: 'find_user().await',
                    note: 'Request A asks the database, and steps aside while it waits.',
                    columns: [
                        { title: 'Thread', boxes: [{ name: 'running', value: 'nothing yet', kind: 'plain' }] },
                        { title: 'Waiting', boxes: [{ name: 'A', value: 'for the database', kind: 'loan' }] },
                    ],
                },
                {
                    code: 'request B arrives',
                    note: 'The same thread starts B. In PHP this would need a second worker.',
                    columns: [
                        { title: 'Thread', boxes: [{ name: 'running', value: 'B', kind: 'owner' }] },
                        { title: 'Waiting', boxes: [{ name: 'A', value: 'for the database', kind: 'loan' }] },
                    ],
                },
                {
                    code: 'B awaits, A’s answer is here',
                    note: 'A goes on from its `.await`, with all its variables, as if nothing had happened.',
                    columns: [
                        { title: 'Thread', boxes: [{ name: 'running', value: 'A', kind: 'owner' }] },
                        { title: 'Waiting', boxes: [{ name: 'B', value: 'for an email server', kind: 'loan' }] },
                    ],
                },
                {
                    code: 'a slow loop, with no .await',
                    note: 'The thread can’t step aside. B’s answer is ready and nobody picks it up. Slow work belongs in a job.',
                    columns: [
                        { title: 'Thread', boxes: [{ name: 'running', value: 'A, for 3 seconds', kind: 'gone' }] },
                        { title: 'Waiting', boxes: [{ name: 'B', value: 'ready, but stuck', kind: 'gone' }] },
                    ],
                },
            ],
        },
        parts: [
            {
                title: 'In order, together, or later',
                text: [
                    'Two awaits: one after the other. Right when the second needs the first.',
                    '`try_join!`: together, and stop at the first error. Right when they’re independent.',
                    'A background task: later, and nobody waits. A queued job: later, and it survives a restart.',
                ],
                code: `let user = find_user().await?;
let posts = posts_of(&user).await?;                     // needs user

let (open, done) = task::try_join!(open(), done())?;    // independent

task::background(async move { cleanup(path).await })?;  // later`,
            },
            {
                title: 'A promise starts, a future waits',
                text: [
                    'In JavaScript, calling an async function runs it to its first `await`. In Rust, calling it runs nothing. So making futures first and awaiting them later does not make them run together.',
                    'To run them together, hand them to something that drives them all: `try_join!` for a few, `task::map` for a list, `task::spawn` for a separate task that starts now.',
                ],
                code: `let a = load(1);          // a plan
let b = load(2);          // another plan
let x = a.await?;         // runs a
let y = b.await?;         // then runs b

let (x, y) = task::try_join!(load(1), load(2))?; // together`,
            },
            {
                title: 'await inside a loop',
                text: [
                    'Good: each step needs the one before, or you’re reading a stream, or you must not flood another server.',
                    'Bad: the steps are independent. For rows, one query is better than many together: `.with(…)`, `is_in(…)`, `create_many`.',
                    'There’s no `forEach` trap: a closure in `.map()` that’s async only builds a list of plans.',
                ],
                code: `while let Some(task) = tasks.try_next().await? { … }  // a stream: good

for id in ids {
    users.push(User::find_or_fail(id).await?);        // N+1: bad
}
let users = User::query().filter(User::id.is_in(ids)).get().await?; // one query`,
            },
            {
                title: 'Dropping cancels',
                text: [
                    'A future that’s dropped stops at the `.await` where it is. `timeout`, `select!` and a browser that goes away can all do that.',
                    'So between two awaits, ask: what if we never get past this one? Use a transaction, or put the work in a job.',
                    'A spawned task is different: dropping its handle doesn’t stop it.',
                ],
            },
            {
                title: 'Don’t block the thread',
                text: [
                    'Every thread serves many requests. `std::thread::sleep`, reading a big file with `std::fs`, or heavy computation stops all of them on that thread.',
                    'Use the async version, or `task::spawn_blocking`, which has its own threads. Laravel does this for password hashing.',
                ],
                code: `task::sleep(1.seconds()).await;                 // others go on
let hash = task::spawn_blocking(|| slow()).await?; // elsewhere`,
            },
            {
                title: 'Why move is everywhere',
                text: [
                    'A closure or task that runs later may outlive the function that made it. It can’t look into that function’s variables, so it takes them: `async move`.',
                    'Need a value in two of them? Clone it before. You’ve seen this in the dashboard: `stats_ids`, `feed_ids`, `insight_ids`.',
                ],
                code: `let feed_ids = project_ids.clone();
let insight_ids = project_ids.clone();

activity => inertia::defer(async move || activity_for(feed_ids).await),
insights => inertia::defer(async move || insights_for(insight_ids).await),`,
            },
            {
                title: 'Sharing on purpose',
                text: [
                    '`Arc<T>`: many owners, counted. Freed when the last one goes. Everyone can read.',
                    '`Mutex<T>`: one at a time may change it. The data is *inside* the lock, so you can’t forget to lock.',
                    '`Arc<Mutex<T>>`: both. But with several servers, memory isn’t shared: use the cache or the database.',
                ],
                code: `let hits = Arc::new(Mutex::new(0));
let mine = Arc::clone(&hits);      // cheap: the counter goes up

tokio::spawn(async move {
    *mine.lock().unwrap() += 1;    // unlocked at the semicolon
});`,
            },
            {
                title: 'What the compiler can’t see',
                text: [
                    'It prevents two threads changing the same memory. It doesn’t prevent two requests changing the same *row*. That needs a transaction, a row lock or a cache lock.',
                    'Don’t hold a lock while you `.await` something slow. Everyone else waits for it too.',
                ],
            },
        ],
        broken: {
            code: `let name = String::from("Website");
let worker = thread::spawn(|| {
    println!("Exporting {name}");
});
worker.join().unwrap();`,
            error: `error[E0373]: closure may outlive the current function, but it borrows \`name\`,
              which is owned by the current function
  |     let worker = thread::spawn(|| {
  |                                ^^ may outlive borrowed value \`name\`
  |         println!("Exporting {name}");
  |                              ---- \`name\` is borrowed here
help: to force the closure to take ownership of \`name\`, use the \`move\` keyword`,
            meaning:
                'This is ownership and lifetimes again. The thread may run longer than this function, so it can’t look into it. You can see that `join` waits; the signature of `spawn` doesn’t say so.',
        },
        fixes: [
            {
                title: 'Give it away',
                code: 'thread::spawn(move || println!("Exporting {name}"));',
                when: 'You don’t need it afterwards.',
            },
            {
                title: 'Give away a clone',
                code: 'let copy = name.clone();\nthread::spawn(move || println!("Exporting {copy}"));',
                when: 'Both need it, and it’s small.',
            },
            {
                title: 'Share it',
                code: 'let shared = Arc::new(report);\nlet mine = Arc::clone(&shared);\nthread::spawn(move || print(&mine));',
                when: 'Both need it, and it’s large.',
            },
        ],
        app: [
            {
                path: 'src/http/handlers/dashboard.rs',
                anchor: 'async fn stats_for(user_id: i64',
                note: 'Four independent counts, together.',
            },
            {
                path: 'src/http/handlers/dashboard.rs',
                anchor: 'let feed_ids = project_ids.clone();',
                lines: 24,
                note: 'Each closure that runs later owns what it needs.',
            },
            {
                path: 'src/jobs/middleware.rs',
                anchor: 'pub async fn without_overlapping',
                note: 'A cache lock works across servers. A `Mutex` would only work inside one program.',
            },
            {
                path: 'src/support/actor.rs',
                anchor: 'pub fn set(user_id: i64)',
                note: 'Per-request data goes in the request’s context, never in a `static`.',
            },
        ],
        recall: [
            {
                question: 'What happens if you forget `.await`?',
                answer: 'Nothing runs. You made a plan and dropped it. The compiler only warns.',
            },
            {
                question: 'What does `Send` mean?',
                answer: 'This value may be moved to another thread. A task needs it because it can continue on a different one after an `.await`.',
            },
            {
                question: 'Does `Arc` let two tasks change a value?',
                answer: 'No. It only shares ownership. To change it, put a lock inside: `Arc<Mutex<T>>`.',
            },
        ],
        practice: [
            'Wait in order',
            'Wait together',
            'Change through a lock',
            'Share between ten tasks',
            'Fix: a task that borrows',
        ],
        change: {
            title: 'Run two queries together',
            steps: [
                'In `insights_for`, the query for `counts` and the query for `busiest` don’t need each other. Make them run together with `task::try_join!`.',
                'Where does the `.map(…)` on the results have to go? And why is `project_ids.clone()` still there?',
                'Run `cargo test`. Nothing should change except the time. Keep this one if you like it.',
            ],
            path: 'src/http/handlers/dashboard.rs',
        },
        concepts: ['async'],
        book: book('ch17-00-async-await', 'Rust Book 17: Async'),
    },
];

/** Every lesson, in the order of `outline.ts`. */
export const lessons: Lesson[] = (Object.keys(outline) as Lesson['id'][]).map((id) => {
    const lesson = [...firstLessons, ...moreLessons].find((item) => item.id === id);
    if (!lesson) throw new Error(`No lesson for ${id}`);
    return lesson;
});

export const lessonFor = (concept: string) => lessons.find((lesson) => lesson.concepts.includes(concept));
