/** How each lesson’s idea goes wrong in production, and what to ask when you review code. */
export interface Story {
    title: string;
    /** What happens, told as a concrete incident in an app like this one. */
    story: string;
    /** When you review code, ask… */
    ask: string[];
}

export const stories: Record<string, Story[]> = {
    syntax: [
        {
            title: 'The semicolon that returned nothing',
            story: 'A helper ends with `total * 100;` instead of `total * 100`. The compiler refuses it, saying it expected `i64` and found `()`. In PHP the same slip, a missing `return`, quietly returns `null` and a report shows 0% for weeks.',
            ask: [
                'Does every function that returns a value end with an expression, not a statement?',
                'Is each `return` an early exit, with the normal result as the last line?',
            ],
        },
    ],
    running: [
        {
            title: 'A blocking call stalls every request',
            story: 'A handler hashes an uploaded file with a slow, synchronous library. Under load, response times jump for everyone, not just uploads: the runtime has a few threads, and each blocked thread can’t run the other requests waiting on it.',
            ask: [
                'Does any `async fn` call something slow that isn’t awaited (file hashing, image resizing, `std::thread::sleep`)? It belongs in `task::spawn_blocking`.',
                'Is any state kept in a `static`? It’s shared by every request in the process, unlike PHP.',
            ],
        },
    ],
    memory: [
        {
            title: 'Cloning in a hot loop',
            story: 'An export clones each task’s body (`task.body.clone()`) just to measure its length. For 50,000 tasks that’s 50,000 heap allocations and copies. `task.body.len()` needed only a loan.',
            ask: [
                'Is each `.clone()` needed because something must own a copy, or would `&` do?',
                'Does a function take `String` where `&str` would be enough?',
            ],
        },
    ],
    ownership: [
        {
            title: 'Using the old copy after an update',
            story: 'In PHP, `$task->complete(); notify($task);` works because `$task` is a shared handle. Here `complete(task, &user)` takes the task and returns the new one; the old variable can’t be used any more, so you can’t notify with a stale status by mistake.',
            ask: [
                'Does a function that changes a value take it (`mut task: Task`) and return the new one, or take `&mut`?',
                'Is anything cloned only to get past a “borrow of moved value” error? Maybe the order of the lines is the real fix.',
            ],
        },
    ],
    lifetimes: [
        {
            title: 'A struct that can’t outlive its request',
            story: 'Someone stores `&str` in a struct to avoid a copy, then tries to put that struct in a cache. It won’t compile: the text belongs to the request, which ends before the cache does. Owning a `String` is the fix.',
            ask: [
                "Does any struct hold a reference (`&`, `'a`)? Will it ever need to live longer than the data it points into?",
                "Is `'static` asked for because the value truly lives for ever, or to silence the compiler?",
            ],
        },
    ],
    types: [
        {
            title: 'A new role nobody handled',
            story: 'A `Guest` role is added. In PHP, every `switch` that forgot it falls into `default` and silently allows or denies. Here every `match` without a `_` arm stops compiling, so each policy is updated on purpose.',
            ask: [
                'Does a `match` on our own enum use `_ =>`? It will swallow variants added later.',
                'Is a value that can be missing an `Option`, and is “a few fixed states” an `enum` rather than a string?',
            ],
        },
    ],
    errors: [
        {
            title: 'An `unwrap` on user input',
            story: 'An unassigned task reaches `task.assignee_id.unwrap()` in a reminder job. The job panics, retries, and panics again until it lands in the failed jobs table. A `let Some(id) = … else { return Ok(()) }` would have skipped it.',
            ask: [
                'Can this `unwrap` or `expect` fail on real data? If so, it should be `?` or a handled case.',
                'Does `?` pass up an error the caller can act on, or should this function handle it?',
                'Is an expected failure (not found, archived, too many attempts) a typed error with a status, rather than a 500?',
            ],
        },
    ],
    traits: [
        {
            title: 'Swapping the scanner in one line',
            story: 'The file scanner needs replacing with an external antivirus service. Handlers ask for `Inject<dyn FileScanner>`, so the change is one `#[singleton(as = dyn FileScanner)]` function. Nothing that uses it changes.',
            ask: [
                'Does a handler depend on a concrete type where a trait would let tests and other implementations in?',
                'Is `dyn` used where the type is known at compile time? `impl Trait` or generics would avoid the indirection.',
            ],
        },
    ],
    async: [
        {
            title: 'A lock held across `.await`',
            story: 'A handler takes a `Mutex` guard, then awaits a database call while still holding it. Under load every request queues behind that one lock and the app looks frozen. Drop the guard before awaiting, or use the cache lock.',
            ask: [
                'Is any lock guard alive across an `.await`?',
                'Are independent awaits in a loop that could be `try_join!` or `task::map` with a limit?',
                'Is a future created and never awaited? Unlike a promise, it never runs.',
            ],
        },
        {
            title: 'N+1 queries, the async way',
            story: '`for project in projects { project.tasks().get().await?; }` makes one query per project, one after another. It looks like `await` in a JavaScript `for` loop because it is. Load the relation with `with`, or batch the work.',
            ask: ['Is there an `.await` inside a loop that talks to the database? Can it be one query?'],
        },
    ],
};
