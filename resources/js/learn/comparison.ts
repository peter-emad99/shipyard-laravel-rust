/** Checked against the installed laravel-rust 0.1.4 docs and source, and the Laravel 13.x docs. */
export type Verdict = 'same' | 'different' | 'missing' | 'extra' | 'neither';

export interface ComparisonRow {
    area: string;
    feature: string;
    verdict: Verdict;
    php: string;
    rust: string;
    /** Pages under laravel.com/docs/13.x and laravel.com/rust/docs. */
    phpDoc?: string;
    rustDoc?: string;
}

export const verdicts: Record<Verdict, { label: string; help: string }> = {
    same: { label: 'Same idea', help: 'Both have it and it works much the same way.' },
    different: { label: 'Different', help: 'Both can do it, but you write or run it differently.' },
    missing: { label: 'Missing in Rust', help: 'PHP has it. Nothing like it was found in 0.1.4.' },
    extra: { label: 'Extra in Rust', help: 'Built in here, but not part of the PHP framework itself.' },
    neither: { label: 'In neither', help: 'Neither framework has it built in.' },
};

const row = (
    area: string,
    feature: string,
    verdict: Verdict,
    php: string,
    rust: string,
    phpDoc?: string,
    rustDoc?: string,
): ComparisonRow => ({ area, feature, verdict, php, rust, phpDoc, rustDoc });

export const comparison: ComparisonRow[] = [
    // Query builder
    row(
        'Query builder',
        'CTEs (WITH …)',
        'neither',
        'No builder method. Use raw SQL or a community package such as `staudenmeir/laravel-cte`.',
        'No builder method. Write the CTE in `db::query!`, with bound variables. Recursive CTEs work (see the Reports workload chart).',
        'queries',
        'database#raw-queries',
    ),
    row(
        'Query builder',
        'Where conditions',
        'different',
        '`where`, `orWhere`, `whereIn`, closures for grouping',
        '`filter` with `&`, `|`, `!` and parentheses. Conditions are values you can name and reuse.',
        'queries#basic-where-clauses',
        'queries#combining-conditions',
    ),
    row(
        'Query builder',
        'Any / all of several conditions',
        'different',
        '`whereAny`, `whereAll`, `whereNone`',
        '`db::any`, `db::all`, and `!` to negate',
        'queries#basic-where-clauses',
        'queries#combining-conditions',
    ),
    row(
        'Query builder',
        'Joins',
        'same',
        '`join`, `leftJoin`, `rightJoin`, `crossJoin`, `joinSub`',
        '`join`, `left_join`, `right_join`, `cross_join`, `db::sub`',
        'queries#joins',
        'queries#joins',
    ),
    row(
        'Query builder',
        'Lateral joins',
        'missing',
        '`joinLateral`, `leftJoinLateral`',
        'No method. Use raw SQL.',
        'queries#joins',
        'queries#joins',
    ),
    row(
        'Query builder',
        'Subqueries',
        'same',
        'Closures or builders in `where`, `select`, `orderBy`',
        'Queries in `is_in`, comparisons, `select`, `order_by`, and `db::exists`',
        'queries#subquery-where-clauses',
        'queries#subqueries-and-exists',
    ),
    row(
        'Query builder',
        'Unions',
        'same',
        '`union`, `unionAll`',
        '`db::union`, `db::union_all`',
        'queries#unions',
        'queries#unions',
    ),
    row(
        'Query builder',
        'Grouping',
        'same',
        '`groupBy`, `having`, `havingRaw`',
        '`group_by`, `having`',
        'queries#ordering-grouping-limit-and-offset',
        'queries#ordering-grouping-limit-and-offset',
    ),
    row(
        'Query builder',
        'Window functions',
        'neither',
        'No builder method. `selectRaw`.',
        'No builder method. `db::raw!` inside `select`.',
        'queries#raw-expressions',
        'queries#raw-expressions',
    ),
    row(
        'Query builder',
        'Raw expressions',
        'different',
        '`DB::raw` and `selectRaw` with `?` bindings',
        '`db::raw!("price > {minimum}")` binds the variable for you. Runtime strings need `AssertSqlSafe`.',
        'queries#raw-expressions',
        'queries#raw-expressions',
    ),
    row(
        'Query builder',
        'Upsert, insert-or-ignore, insert-using',
        'same',
        '`upsert`, `insertOrIgnore`, `insertUsing`',
        '`upsert` (with `db::excluded`), `insert_or_ignore`, `insert_using`',
        'queries#upserts',
        'queries#upserts',
    ),
    row(
        'Query builder',
        'JSON, full-text and vector search',
        'same',
        '`whereJsonContains`, `whereFullText`, `whereVectorSimilarTo`',
        '`json_contains`, full-text conditions, vector similarity',
        'queries#json-where-clauses',
        'queries#json-columns',
    ),
    row(
        'Query builder',
        'Chunking and streaming',
        'same',
        '`chunkById`, `lazyById`, `cursor`',
        '`chunk_by_id`, `lazy_by_id`, `cursor` as async streams',
        'queries#chunking-results',
        'queries#chunking-and-streaming',
    ),
    row(
        'Query builder',
        'Locks',
        'different',
        '`lockForUpdate`, `sharedLock`',
        '`lock_for_update`, `shared_lock`, plus `skip_locked` and `no_wait`',
        'queries#pessimistic-locking',
        'queries#pessimistic-locking',
    ),
    row(
        'Query builder',
        'Joined updates and deletes',
        'different',
        'Table queries accept joins',
        'Table queries reject them: filter by a subquery. Model queries wrap it for you.',
        'queries#update-statements',
        'queries#updates',
    ),
    row(
        'Query builder',
        'Debugging',
        'different',
        '`dd`, `dump`, `toSql`, `ddRawSql`',
        '`to_sql()` and `db::listen`',
        'queries#debugging',
        'queries#debugging',
    ),

    // Database
    row(
        'Database',
        'Databases',
        'different',
        'MySQL, MariaDB, PostgreSQL, SQLite, SQL Server, and MongoDB through a package',
        'PostgreSQL, MySQL, MariaDB and SQLite. Each is a Cargo feature.',
        'database',
        'database#drivers',
    ),
    row(
        'Database',
        'Migration rollback',
        'missing',
        '`down()` and `migrate:rollback`',
        'Forward-only on purpose. Write a new migration to undo one.',
        'migrations#rolling-back-migrations',
        'migrations',
    ),
    row(
        'Database',
        'Transactions',
        'same',
        '`DB::transaction`, nested savepoints, retry attempts',
        '`db::transaction`, savepoints, `transaction_with_attempts`',
        'database#database-transactions',
        'database#transactions',
    ),
    row(
        'Database',
        'Read/write connections',
        'same',
        '`read` / `write` / `sticky` config',
        '`DB_READ_HOSTS` and sticky reads',
        'database#read-and-write-connections',
        'database#read-and-write-connections',
    ),

    // Models
    row(
        'Models',
        'Column names',
        'different',
        'Strings, checked when the query runs',
        'Typed columns such as `Task::status`. A wrong name or type doesn’t compile. `col("…")` and raw SQL are still checked when they run.',
        'eloquent',
        'models#filtering-with-typed-columns',
    ),
    row(
        'Models',
        'Lazy loading',
        'missing',
        '`$post->comments` loads itself, unless you turn that off',
        'You load with `with`. Reading an unloaded relationship panics and names the missing `with`.',
        'eloquent-relationships#eager-loading',
        'model-relationships#reading-loaded-relationships',
    ),
    row(
        'Models',
        'Relationships',
        'same',
        'One-to-many, many-to-many, through, polymorphic, of-many',
        'The same set, declared as typed fields',
        'eloquent-relationships',
        'model-relationships',
    ),
    row(
        'Models',
        'Soft deletes',
        'missing',
        '`SoftDeletes` trait, `withTrashed`, `restore`',
        'A `soft_deletes()` column helper, but models don’t filter or restore. Add your own scope.',
        'eloquent#soft-deleting',
        'schema',
    ),
    row(
        'Models',
        'Global scopes',
        'missing',
        'Applied to every query',
        'Local scopes only: functions you pass to `filter` or `scope`',
        'eloquent#global-scopes',
        'models#scopes',
    ),
    row(
        'Models',
        'Casts and accessors',
        'different',
        '`casts()`, `Attribute` accessors and mutators',
        'The field’s Rust type is the cast: enums, JSON structs, `Encrypted<T>`. Computed values are methods or response structs.',
        'eloquent-mutators',
        'models#defining-fields',
    ),
    row(
        'Models',
        'Mass assignment',
        'different',
        '`$fillable` / `$guarded`',
        '`#[laravel::input(fills = Task)]` lists the allowed fields, and `create!` checks required columns at compile time',
        'eloquent#mass-assignment',
        'models#fill-structs',
    ),
    row(
        'Models',
        'Events and observers',
        'different',
        'Model events and observer classes',
        'A `Hooks` trait plus `Created<T>`, `Updated<T>`, `Deleted<T>` listeners',
        'eloquent#events',
        'models#hooks',
    ),
    row(
        'Models',
        'Pruning',
        'missing',
        '`Prunable` and `model:prune`',
        'Write a scheduled job or command',
        'eloquent#pruning-models',
        'scheduling',
    ),
    row(
        'Models',
        'Factories',
        'same',
        'States, relationships, recycle',
        'States, relationships, recycle',
        'eloquent-factories',
        'factories',
    ),

    // HTTP
    row(
        'HTTP',
        'Handlers',
        'different',
        'Controllers. Arguments resolve at runtime.',
        'Async functions. Extractors such as `Valid<T>` and `Authenticated<User>` are part of the signature.',
        'controllers',
        'handlers',
    ),
    row(
        'HTTP',
        'Validation',
        'different',
        'Form requests and rule arrays',
        'Typed structs with `#[validate(..)]`. A handler that takes `Valid<T>` only runs with valid input.',
        'validation',
        'validation',
    ),
    row('HTTP', 'Live validation (Precognition)', 'missing', 'First-party package', 'Not found', 'precognition'),
    row(
        'HTTP',
        'API resources and JSON:API',
        'missing',
        '`JsonResource`, JSON:API resources',
        'Response structs with Serde',
        'eloquent-resources',
        'models#serializing-models',
    ),
    row(
        'HTTP',
        'Views',
        'different',
        'Blade, with components and directives',
        'MiniJinja templates. No Blade and no Livewire.',
        'blade',
        'templates',
    ),
    row(
        'HTTP',
        'Inertia',
        'different',
        'Official adapter package',
        'Documented as part of the framework, with live props wired to broadcasts',
        'frontend',
        'inertia',
    ),
    row('HTTP', 'Head metadata', 'different', 'A package', 'Built in', undefined, 'head'),
    row(
        'HTTP',
        'Localization',
        'missing',
        'Language files, `__()`, pluralized translations',
        'Not found',
        'localization',
    ),
    row('HTTP', 'Maintenance mode', 'missing', '`php artisan down`', 'No command', 'configuration#maintenance-mode'),
    row('HTTP', 'Image processing', 'missing', 'Documented in Laravel 13', 'Not found. Use a Rust crate.', 'images'),

    // Background work
    row(
        'Background work',
        'Durable workflows',
        'extra',
        'Not in the framework. Community packages exist.',
        'Steps, sleeps, waits and resumes that survive deploys',
        undefined,
        'workflows',
    ),
    row(
        'Background work',
        'Queues',
        'different',
        'Batches, chains, middleware, unique jobs, backoff',
        'Batches, chains, middleware, debounced jobs (no unique jobs; SQS FIFO can deduplicate), backoff',
        'queues',
        'queues',
    ),
    row(
        'Background work',
        'Queue drivers',
        'different',
        'Adds Beanstalkd',
        'Database, Redis, SQS, Laravel Cloud, sync, discard',
        'queues',
        'queues#drivers',
    ),
    row(
        'Background work',
        'Queue dashboard (Horizon)',
        'missing',
        'First-party package',
        'Queue commands, no dashboard',
        'horizon',
        'queues',
    ),
    row(
        'Background work',
        'Scheduling',
        'same',
        'Cron frequencies, overlap locks, one server, sub-minute',
        'The same',
        'scheduling',
        'scheduling',
    ),
    row(
        'Background work',
        'Concurrency',
        'different',
        '`Concurrency::run` uses separate processes or forks',
        '`task::try_join!` and `task::map` run in the same process',
        'concurrency',
        'tasks',
    ),
    row(
        'Background work',
        'Runtime',
        'different',
        'Usually a fresh boot per request. Octane keeps it in memory.',
        'One compiled server that stays in memory',
        'octane',
        'lifecycle',
    ),

    // Auth
    row(
        'Auth and security',
        'Policies and gates',
        'different',
        'Policies and gates',
        '`#[policy]` structs returning `Access`',
        'authorization',
        'authorization',
    ),
    row(
        'Auth and security',
        'API tokens (Sanctum)',
        'missing',
        'First-party package',
        'No equivalent. Build a request guard, as Shipyard does.',
        'sanctum',
        'authentication#request-guards',
    ),
    row('Auth and security', 'OAuth server (Passport)', 'missing', 'First-party package', 'Not found', 'passport'),
    row(
        'Auth and security',
        'Two-factor and passkeys',
        'missing',
        'Two-factor login through Fortify and the starter kits',
        'Not found',
        'fortify',
    ),
    row('Auth and security', 'Social login', 'different', 'Socialite package', 'Built in', 'socialite', 'social-login'),
    row(
        'Auth and security',
        'Secrets in JSON',
        'different',
        'Hide with `$hidden`',
        'Password hashes and `Encrypted<T>` must be skipped, or the model doesn’t compile',
        'eloquent-serialization',
        'models#serializing-models',
    ),

    // Services
    row(
        'Services',
        'Broadcasting',
        'different',
        'Reverb, Pusher or Ably',
        'Documents Reverb, which speaks the Pusher protocol',
        'broadcasting',
        'broadcasting',
    ),
    row(
        'Services',
        'Reverb in production',
        'different',
        'Host Reverb yourself, or use a managed service',
        'The bundled Reverb server is documented as development-only. The docs point production to Laravel Cloud.',
        'reverb',
        'websockets',
    ),
    row(
        'Services',
        'Cache stores',
        'different',
        'Adds file, Memcached, DynamoDB and others',
        'Memory, database, Redis, failover, or your own',
        'cache',
        'cache',
    ),
    row(
        'Services',
        'Notifications',
        'different',
        'Mail, database, broadcast, plus packages',
        'Mail, Slack and SMS are documented. Other channels are your own.',
        'notifications',
        'notifications',
    ),
    row(
        'Services',
        'Search',
        'different',
        'Scout package',
        'Built in. Enum columns can’t be indexed.',
        'scout',
        'search',
    ),
    row('Services', 'Feature flags', 'different', 'Pennant package', 'Built in', 'pennant', 'feature-flags'),
    row(
        'Services',
        'Tracing (OpenTelemetry)',
        'extra',
        'Not in the framework. Packages exist.',
        'Built in for requests, queries, jobs and more',
        undefined,
        'tracing',
    ),
    row('Services', 'Billing (Cashier)', 'missing', 'Stripe and Paddle packages', 'Not found', 'billing'),
    row(
        'Services',
        'AI SDK and MCP',
        'missing',
        'First-party AI SDK and MCP',
        'No SDK. Search supports embeddings.',
        'ai-sdk',
        'search#semantic-search',
    ),
    row(
        'Services',
        'Monitoring (Telescope, Pulse)',
        'missing',
        'First-party packages',
        'Logs, traces and `db::listen`, no dashboard',
        'telescope',
        'tracing',
    ),

    // Tooling
    row(
        'Tooling',
        'Tinker (REPL)',
        'missing',
        '`php artisan tinker`',
        'No REPL. Write a command or a test.',
        'artisan#tinker',
        'console',
    ),
    row(
        'Tooling',
        'Generators',
        'missing',
        '`make:model`, `make:controller` and many more',
        '`make:migration` only',
        'artisan',
        'migrations',
    ),
    row(
        'Tooling',
        'Collections',
        'different',
        '`collect()` and Eloquent collections',
        'Rust’s `Vec`, `HashMap` and iterators',
        'collections',
    ),
    row(
        'Tooling',
        'Facades',
        'different',
        '`Cache::get()`',
        'Module functions: `cache::get()`',
        'facades',
        'structure',
    ),
    row(
        'Tooling',
        'Compile-time checks',
        'extra',
        'Static analysis is an add-on',
        'Types, null handling and data races are checked before it runs. The cost is build time.',
        undefined,
        'development',
    ),
    row(
        'Tooling',
        'Tests and fakes',
        'same',
        'HTTP, database, queue, mail and time helpers',
        'The same kinds of helpers',
        'testing',
        'testing',
    ),
    row('Tooling', 'Browser tests', 'missing', 'Dusk, and Pest’s browser testing', 'Not found', 'dusk', 'testing'),
    row(
        'Tooling',
        'Deploying',
        'different',
        'PHP runtime and Composer dependencies',
        'A compiled binary. Migrations are inside it.',
        'deployment',
        'deployment',
    ),
    row(
        'Tooling',
        'Ecosystem',
        'different',
        'Large and mature. Laravel 13 needs PHP 8.3 or later.',
        'Version 0.1, so expect changes. You can use any Rust crate.',
        'releases',
        'packages',
    ),
];

export const codePairs: { title: string; note: string; php: string; rust: string }[] = [
    {
        title: 'A CTE',
        note: 'Neither builder has one, so both use raw SQL. In Rust, {user_id} is bound as a parameter.',
        php: `$rows = DB::select(
    'WITH mine AS (
        SELECT project_id FROM project_user
        WHERE user_id = ?
    )
    SELECT * FROM tasks
    WHERE project_id IN (SELECT project_id FROM mine)',
    [$userId],
);`,
        rust: `let rows = db::query!(
    "WITH mine AS (
        SELECT project_id FROM project_user
        WHERE user_id = {user_id}
    )
    SELECT * FROM tasks
    WHERE project_id IN (SELECT project_id FROM mine)"
)
.select_as::<TaskRow>()
.await?;`,
    },
    {
        title: 'Filtering and eager loading',
        note: 'A misspelled column is a runtime error in PHP and a compile error in Rust.',
        php: `$tasks = Task::query()
    ->whereNull('completed_at')
    ->where(fn ($query) => $query
        ->where('priority', 'urgent')
        ->orWhere('due_on', '<', today()))
    ->with(['project', 'assignee'])
    ->paginate(12);`,
        rust: `let tasks = Task::query()
    .filter(Task::completed_at.is_null())
    .filter(
        Task::priority.eq(Priority::Urgent)
            | Task::due_on.lt(laravel::now().date()),
    )
    .with((Task::project, Task::assignee))
    .paginate(12)
    .await?;`,
    },
    {
        title: 'Validating and storing',
        note: 'The PHP rules run when asked. The Rust handler can’t be called without valid input.',
        php: `public function store(Request $request)
{
    $data = $request->validate([
        'name' => ['required', 'max:80'],
    ]);

    $project = $request->user()
        ->ownedProjects()
        ->create($data);

    return to_route('projects.show', $project);
}`,
        rust: `#[laravel::input(fills = Project)]
pub struct NewProject {
    #[validate(required, max_length(80))]
    pub name: String,
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<NewProject>,
) -> laravel::Result<Redirect> {
    let project =
        create!(Project { owner: &user, ..input }).await?;

    Ok(redirect!(show, &project))
}`,
    },
];
