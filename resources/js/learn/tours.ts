import type { CodeRef } from './source';

/** A guided walk through one real request, stop by stop. `npm run check:learning` resolves every ref. */
export interface Tour {
    id: string;
    title: string;
    summary: string;
    stops: Stop[];
}

export interface Stop {
    title: string;
    ref: CodeRef;
    /** What to notice here. */
    explain: string;
    question: string;
    answer: string;
    /** Lessons that explain the Rust on this stop. */
    lessons: string[];
}

export const tours: Tour[] = [
    {
        id: 'open-a-task',
        title: 'Open a task',
        summary: 'GET /tasks/42, from the route to the Inertia page.',
        stops: [
            {
                title: 'The route',
                ref: {
                    path: 'src/routes/web.rs',
                    anchor: 'resource!(tasks::{index, show, update, destroy});',
                    lines: 1,
                },
                explain:
                    '`resource!` is a macro that registers the standard routes for the listed handlers, so `GET /tasks/{task}` goes to `tasks::show`.',
                question: 'Why is `resource!` a macro and not a function?',
                answer: 'It takes handler names as tokens and writes one route per name, with the right method and path. A function can’t take a list of names like that.',
                lessons: ['macros', 'modules'],
            },
            {
                title: 'The middleware',
                ref: { path: 'src/routes/web.rs', anchor: 'pub fn verified() -> MiddlewareGroup {', lines: 6 },
                explain:
                    'The task routes sit inside a group with these three. `Authenticate` stops guests, `RequireVerifiedEmail` stops unverified users, and `remember_actor` stores who is acting for the activity log.',
                question: 'What happens to a guest before `tasks::show` is ever called?',
                answer: '`Authenticate` answers with a redirect to the login page. The handler never runs.',
                lessons: ['running'],
            },
            {
                title: 'Remembering the actor',
                ref: { path: 'src/http/middleware/mod.rs', anchor: 'pub async fn remember_actor(' },
                explain:
                    'Middleware is an async function that gets the request and `next`. `if let Some(user)` only runs for a signed-in user; `next.run(request).await` passes the request on.',
                question: 'Why does `actor::set` use the request context instead of a `static`?',
                answer: 'A `static` is shared by every request in the process. The context belongs to this request only.',
                lessons: ['running', 'async'],
            },
            {
                title: 'The handler’s arguments',
                ref: { path: 'src/http/handlers/tasks.rs', anchor: 'pub async fn show(', lines: 6 },
                explain:
                    'Each argument is an extractor: the framework builds it from the request by its type. `Authenticated(user)` unpacks the signed-in user; `task: Task` loads the task from `{task}` or answers 404.',
                question: 'What does the handler get if the task id doesn’t exist?',
                answer: 'It isn’t called: loading `Task` fails first and the framework answers 404.',
                lessons: ['types', 'syntax'],
            },
            {
                title: 'The policy',
                ref: { path: 'src/models/task.rs', anchor: 'pub async fn view(user: &User, task: &Task)' },
                explain:
                    '`user.authorize(TaskPolicy::view, &task).await?` calls this. Any role means allowed; not a member means `deny_as_not_found`, so outsiders can’t even tell the task exists.',
                question: 'Where does the 404 for a non-member come from?',
                answer: '`authorize` returns an error for the denial, and `?` in the handler passes it up; the framework turns `deny_as_not_found` into a 404.',
                lessons: ['errors', 'types'],
            },
            {
                title: 'Loading what the page needs',
                ref: {
                    path: 'src/http/handlers/tasks.rs',
                    anchor: '.with((Task::project, Task::creator, Task::assignee))',
                    lines: 4,
                },
                explain:
                    '`with` eager-loads relations in a few queries, like Laravel’s `with`. Reading a relation that wasn’t loaded panics with a message naming the missing `with`.',
                question: 'Why does `find_or_fail(task.id)` run again when we already have `task`?',
                answer: 'The extractor loaded the bare task. This query loads it again with its relations, in one go.',
                lessons: ['async', 'iterators'],
            },
            {
                title: 'The Inertia response',
                ref: { path: 'src/http/handlers/tasks.rs', anchor: 'Ok(inertia::render(', nth: 2, lines: 6 },
                explain:
                    '`inertia::render` names the React page and passes props built with `props!`. The handler returns `Result<Page>`, so `Ok(…)` wraps it.',
                question: 'What turns this into HTML on the first visit and JSON on later ones?',
                answer: 'The framework’s Inertia support: it checks the `X-Inertia` header and renders the page (with SSR) or sends the props as JSON.',
                lessons: ['macros', 'errors'],
            },
        ],
    },
    {
        id: 'upload-an-attachment',
        title: 'Upload an attachment',
        summary: 'POST /tasks/42/attachments: validation, a virus scan, storage, and a database row.',
        stops: [
            {
                title: 'The route',
                ref: {
                    path: 'src/routes/web.rs',
                    anchor: 'route.post("/tasks/{task}/attachments", task_attachments::store);',
                    lines: 1,
                },
                explain: 'One line maps the method and path to a handler function. No controller class.',
                question: 'What would `{task}` become in the handler?',
                answer: 'A loaded `Task`, because the handler asks for `task: Task`.',
                lessons: ['modules'],
            },
            {
                title: 'The rules',
                ref: { path: 'src/http/handlers/task_attachments.rs', anchor: 'pub struct NewAttachment {', lines: 4 },
                explain:
                    'Validation rules are attributes on the field. `AttachmentFile` is this app’s own rule, a type that implements `ValidationRule`.',
                question: 'If the file is 20 MB, does the handler body run?',
                answer: 'No. `Valid<NewAttachment>` can only be built if every rule passed, so the framework answers with a validation error first.',
                lessons: ['macros', 'traits'],
            },
            {
                title: 'The custom rule',
                ref: { path: 'src/support/rules.rs', anchor: 'impl ValidationRule for AttachmentFile {' },
                explain:
                    '`let … else` returns early when there’s no file; `match` on the extension gives `allowed`; text files are sniffed with `is_text`.',
                question: "Why does `validate` take `&Field<'_>` and not `Field`?",
                answer: 'It only needs to look at the submitted value. The loan ends when the rule returns.',
                lessons: ['lifetimes', 'traits'],
            },
            {
                title: 'The scanner, through a trait',
                ref: {
                    path: 'src/http/handlers/task_attachments.rs',
                    anchor: 'if !scanner.is_safe(&input.file).await? {',
                    lines: 3,
                },
                explain:
                    '`scanner` is `Inject<dyn FileScanner>`: the handler knows the promise, not the type. `invalid!` returns a validation error for the field.',
                question: 'How would a test make the scanner refuse a file?',
                answer: 'Bind a different `FileScanner` in the container for that test; the handler doesn’t change.',
                lessons: ['traits'],
            },
            {
                title: 'Storing and saving',
                ref: {
                    path: 'src/http/handlers/task_attachments.rs',
                    anchor: 'let size = input.file.size() as i64;',
                    lines: 9,
                },
                explain:
                    '`as i64` converts the size for the database column. `store` puts the file on the disk; `create!` inserts the row, checking field names at compile time.',
                question: 'The insert fails after the file was stored. What’s left behind?',
                answer: 'A file nobody links to: `?` leaves the function but doesn’t undo the upload.',
                lessons: ['errors', 'macros'],
            },
        ],
    },
    {
        id: 'background-export',
        title: 'A background export',
        summary: 'POST /projects/launch/export: queue a chain of jobs, retry, and report failure.',
        stops: [
            {
                title: 'Dispatching the chain',
                ref: { path: 'src/http/handlers/project_exports.rs', anchor: 'queue::chain((', lines: 18 },
                explain:
                    'Two jobs in a tuple run one after the other on the queue. `.catch` names a job to run if any step fails. The handler returns at once.',
                question: 'Why is `path` cloned for the first job but not the second?',
                answer: 'Both jobs need it. The first gets a copy; the second takes the original, which isn’t used after.',
                lessons: ['ownership', 'async'],
            },
            {
                title: 'The job’s settings',
                ref: {
                    path: 'src/jobs/export_project.rs',
                    anchor: '#[job(queue = "exports", retry_for = 10.minutes()',
                    lines: 2,
                },
                explain:
                    'The `#[job]` attribute sets the queue, how long to keep retrying, how many errors to allow, the wait between tries, and a timeout.',
                question: 'Where does Laravel PHP keep these settings?',
                answer: 'As properties on the job class (`$tries`, `$backoff`, `$timeout`). Here they’re checked when compiling.',
                lessons: ['macros'],
            },
            {
                title: 'Not running twice at once',
                ref: { path: 'src/jobs/middleware.rs', anchor: 'pub async fn without_overlapping(' },
                explain:
                    'Job middleware takes a cache lock named after the project. If another worker holds it, the job is released and tried again in 5 seconds.',
                question: 'Why a cache lock and not a `Mutex`?',
                answer: 'Workers can run on different servers. A `Mutex` only works inside one process; the cache is shared.',
                lessons: ['async', 'running'],
            },
            {
                title: 'Reading in pages',
                ref: {
                    path: 'src/jobs/export_project.rs',
                    anchor: 'while let Some(task) = tasks.try_next().await? {',
                    lines: 1,
                },
                explain:
                    '`lazy_by_id(500)` fetches 500 rows at a time; `while let` keeps going until the stream gives `None`.',
                question: 'Is this `.await` in a loop an N+1 problem?',
                answer: 'No: each await fetches the next page of 500 rows when it’s needed. It waits on purpose to keep memory low.',
                lessons: ['async', 'iterators'],
            },
            {
                title: 'When it fails',
                ref: { path: 'src/jobs/export_project.rs', anchor: 'async fn catch(self, error: &laravel::Error)' },
                explain:
                    'After the retries run out, the `catch` job records the failure and sends the user an inbox notice with the error’s message.',
                question: 'Why does `catch` get the error as `&laravel::Error`?',
                answer: 'It only reads the message. The framework keeps ownership of the error.',
                lessons: ['errors', 'ownership'],
            },
        ],
    },
];

export const tourUrl = (id: string) => `/rust/tours?tour=${id}`;
