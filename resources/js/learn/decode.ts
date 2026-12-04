/** Real code from the app, with every piece explained. Click a piece to read it. */
export interface Piece {
    text: string;
    note?: string;
}

export interface Decoded {
    title: string;
    path: string;
    pieces: Piece[];
    /** The same idea in Laravel PHP, to compare. */
    php?: string;
}

/** `[[code‖note]]` marks a piece. Everything else is plain code. */
function parse(source: string): Piece[] {
    return source.split(/(\[\[.+?‖.+?\]\])/).map((part) => {
        const [, text, note] = /^\[\[(.+?)‖(.+?)\]\]$/.exec(part) ?? [];
        return note ? { text, note } : { text: part };
    });
}

export const decoded: Decoded[] = [
    {
        title: 'A type and what it can do',
        path: 'src/models/project.rs',
        pieces: parse(`[[#[derive(‖An attribute: instructions about the item below. derive writes standard code for you.]][[Clone, Copy‖May be copied by just using it, like a number.]], [[Debug‖Can be printed for developers, with {:?}.]], [[PartialEq, Eq‖Can be compared with ==.]], [[Serialize, Deserialize‖To JSON and back.]], [[Enum‖The framework’s own: lets it be a database column.]])]
#[serde([[rename_all = "snake_case"‖In JSON, Owner is written “owner”.]])]
[[pub‖Visible outside this file.]] [[enum‖One of a fixed list.]] MemberRole {
    [[Owner‖A variant: one of the possible values.]],
    Editor,
    Viewer,
}

[[impl‖Functions that belong to this type, apart from its data.]] MemberRole {
    pub [[fn‖Function.]] label([[self‖The value itself. Without &, it’s taken; fine here, because it’s Copy.]]) [[->‖What it returns.]] [[&'static str‖A look at text that’s inside the program, so it’s always valid.]] {
        [[match‖Like PHP’s match. Must cover every variant. It’s the last line, so its value is returned.]] self {
            [[Self‖The type we’re in: MemberRole.]][[::‖Inside a type or module: “its”.]]Owner [[=>‖If it looks like the left, the value is the right.]] "an owner",
            Self::Editor => "an editor",
            Self::Viewer => "a viewer",
        }
    }
}`),
    },
    {
        title: 'A handler, from top to bottom',
        path: 'src/http/handlers/task_attachments.rs',
        pieces: parse(`pub [[async‖May wait without blocking the thread. Calling it gives a Future.]] fn show([[Authenticated(user)‖A pattern in an argument: opens the wrapper and names the inside user.]][[: Authenticated<User>‖The argument’s type. Laravel reads it and supplies the signed-in user, or stops the request.]], [[attachment: Attachment‖Loaded from the URL by its type, like route model binding.]]) -> [[laravel::Result<FileResponse>‖Either a file download or an error.]] {
    [[let‖A new variable. Read-only, because there’s no mut.]] task = [[Task::find_or_fail‖:: because it’s called on the type, like a static method.]](attachment.task_id)[[.await‖Run the Future. Wait here, letting other requests use the thread.]][[?‖If it failed, return the error from show now. Otherwise take the value out.]];

    user.[[authorize‖. because it’s called on a value.]]([[TaskPolicy::view‖The function itself is passed, not called: no parentheses.]], [[&task‖Lend the task to read. We still own it after.]]).await?;

    Ok(storage::download(&attachment.path)?.name(&attachment.name))
}`),
    },
    {
        title: 'A chain with closures',
        path: 'src/models/task.rs',
        pieces: parse(`pub async fn reviewers([[&self‖A method that only reads this task.]], project: [[&Project‖Borrows the project: looks, doesn’t keep it.]]) -> laravel::Result<[[Vec<User>‖A list of users. <…> fills in what the list holds.]]> {
    let members = project
        .members()
        .joined()
        .query([[|members|‖A closure: |arguments| then the body. Like members => … in JavaScript.]] members.filter(Membership::role.ne(MemberRole::Viewer)))
        .get()
        .await?;

    [[Ok(‖It worked, and this is the value.]]members
        [[.into_iter()‖Go through the list and take each member out. iter() would only lend them.]]
        [[.filter(‖Keep the ones where the closure says true. Nothing runs yet: it’s a plan.]]|member| member.id == project.owner_id [[||‖Or.]] self.assignee_id != [[Some(member.id)‖assignee_id is an Option, so it’s compared with an Option.]])
        [[.map(‖Turn each one into something else.]]|member| member.model)
        [[.collect()‖Now run the plan, and build the list. The return type says it’s a Vec.]])
}`),
    },
    {
        title: 'Storing a task: guards, let chains and a macro',
        path: 'src/http/handlers/project_tasks.rs',
        pieces: parse(`pub async fn store(
    [[Authenticated(user): Authenticated<User>‖Unpack the signed-in user right in the argument list.]],
    project: Project,
    [[Valid(input): Valid<NewTask>‖Only reachable if the form passed every rule on NewTask. input is the checked data.]],
) -> laravel::Result<Redirect> {
    if project.is_archived() {
        return [[Err(ProjectArchived { name: project.name }.into())‖Leave early with a domain error. .into() turns ProjectArchived into the framework’s error type, through a From impl.]];
    }

    [[if let Some(assignee_id) = input.assignee_id‖If the form has an assignee, call it assignee_id…]]
        [[&& !project.has_member(assignee_id).await?‖…and that person isn’t a member. A let chain: a pattern and a condition in one if (Rust 2024).]]
    {
        [[invalid!(assignee_id => "Assign the task to a project member.");‖A macro that returns a validation error for that field, like throwing a ValidationException.]]
    }

    let status = input.status[[.unwrap_or(TaskStatus::Todo)‖The status, or To do if the form left it out. Like ?? in PHP.]];

    [[let mut task‖mut: this variable will change further down.]] = [[create!(‖A macro that inserts a row. It checks the field names against the model while compiling.]]Task {
        project: [[&project‖Lend the project; the macro takes its id.]],
        creator: &user,
        body: input.body[[.clone()‖input is still needed below, so copy the body instead of taking it.]].unwrap_or_default(),
        [[..&input‖“The rest of the fields from input”, the struct update syntax.]]
    })
    .await?;`),
        php: `public function store(StoreTaskRequest $request, Project $project)
{
    if ($project->isArchived()) {
        throw new ProjectArchived($project->name);
    }

    if ($request->assignee_id && ! $project->hasMember($request->assignee_id)) {
        throw ValidationException::withMessages(['assignee_id' => 'Assign the task to a project member.']);
    }

    $task = $project->tasks()->create([
        ...$request->validated(),
        'creator_id' => $request->user()->id,
        'status' => $request->status ?? TaskStatus::Todo,
        'body' => $request->body ?? '',
    ]);`,
    },
    {
        title: 'A policy: match with guards',
        path: 'src/models/task.rs',
        pieces: parse(`pub async fn update(user: &User, task: &Task) -> laravel::Result<[[Access‖Allow, deny with a message, or deny as 404.]]> {
        match [[Self::role(user, task).await?‖The user’s role in the task’s project: Some(role), or None for a non-member.]] {
            Some([[MemberRole::Owner | MemberRole::Editor‖| in a pattern: either of these.]]) => Ok(Access::allow()),
            Some(MemberRole::Viewer) [[if task.assignee_id == Some(user.id)‖A guard: this arm only counts when the condition is true too.]] => Ok(Access::allow()),
            [[Some(MemberRole::Viewer)‖Every other viewer: the guard above didn’t pass.]] => Ok(Access::deny("Viewers can only update their own tasks.")),
            [[None‖Not a member. Leaving this arm out would be a compile error: every case must be covered.]] => Ok(Access::deny_as_not_found()),
        }
    }`),
        php: `public function update(User $user, Task $task): Response
{
    return match ($task->project->roleOf($user)) {
        Role::Owner, Role::Editor => Response::allow(),
        Role::Viewer => $task->assignee_id === $user->id
            ? Response::allow()
            : Response::deny('Viewers can only update their own tasks.'),
        null => Response::denyAsNotFound(),
    };
}`,
    },
    {
        title: 'A validation rule: let-else and a loan with a lifetime',
        path: 'src/support/rules.rs',
        pieces: parse(`[[impl ValidationRule for AttachmentFile‖AttachmentFile keeps the framework’s ValidationRule promise.]] {
    async fn validate(&self, field: [[&Field<'_>‖A loan of the field. '_ says it holds a loan of its own (the submitted value); the compiler works out how long.]]) -> [[Result<(), RuleError>‖Nothing back if it passes; a RuleError if not.]] {
        [[let Some(file) = field.value.and_then(|value| value.as_file()) else‖Take the file out of the field, or else…]] {
            [[return Ok(());‖…leave: no file means nothing to check. The else block must leave.]]
        };

        let allowed = [[match file.extension()‖match gives a value, so it can sit on the right of let.]] {
            Some(extension) => [[BINARY.contains(&extension)‖BINARY is a const array. contains wants a loan, hence &.]],
            None => is_text(file).await?,
        };

        if !allowed {
            return Err(field.reject("The :attribute must be an image, PDF, ZIP or text file."));
        }

        [[Ok(())‖It worked, and there’s nothing to give back.]]
    }
}`),
        php: `class AttachmentFile implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! $value instanceof UploadedFile) {
            return;
        }

        $allowed = $value->extension() !== null
            ? in_array($value->extension(), self::BINARY)
            : $this->isText($value);

        if (! $allowed) {
            $fail('The :attribute must be an image, PDF, ZIP or text file.');
        }
    }
}`,
    },
    {
        title: 'A conversion: From and into',
        path: 'src/models/user.rs',
        pieces: parse(`[[impl From<&User> for Address‖How to make an Address from a loaned User. Writing From also gives you .into() for free.]] {
    fn from(user: &User) -> [[Self‖The type being implemented: Address.]] {
        Address::new(&user.email)[[.with_name(&user.name)‖A builder: each call returns the updated Address.]]
    }
}

[[impl ReceivesMail for User‖User keeps the promise “can receive mail”.]] {
    fn mail_address(&self) -> Option<Address> {
        Some([[self.into()‖Uses the From impl above. The return type says the target is Address.]])
    }`),
    },
    {
        title: 'Work after the response: move and a background task',
        path: 'src/http/handlers/task_attachments.rs',
        pieces: parse(`pub async fn destroy(Authenticated(user): Authenticated<User>, attachment: Attachment) -> laravel::Result<Redirect> {
    let task = Task::find_or_fail(attachment.task_id).await?;

    user.authorize(TaskPolicy::update, &task).await?;

    let path = [[attachment.path.clone()‖Copy the path: attachment is used up by delete() on the next line.]];

    [[attachment.delete()‖delete takes attachment by value. After this line, attachment can’t be used.]].await?;

    // Nobody waits for the disk. If it fails, the worst that's left is a file no page links to...
    task::background([[async move‖An async block that owns what it uses. It runs after this function returns, so it can’t borrow.]] { storage::delete([[&path‖Lends the block’s own path to delete.]]).await })?;

    Ok(Redirect::back())`),
        php: `public function destroy(Attachment $attachment)
{
    $this->authorize('update', $attachment->task);

    $path = $attachment->path;
    $attachment->delete();

    dispatch(fn () => Storage::delete($path))->afterResponse();

    return back();
}`,
    },
    {
        title: 'A feature test',
        path: 'tests/projects.rs',
        pieces: parse(`[[#[laravel::test]‖Turns the function into a test with a fresh app and database.]]
async fn creating_a_project_makes_you_its_owner([[app: Application‖The test app, given to the test by the attribute.]]) -> laravel::Result<()> {
    let user = [[User::factory().create().await?‖A factory, like PHP’s. ? fails the test if the insert fails.]];

    app.post("/projects")
        .acting_as(&user)
        .form([[[("name", "Rocket"), ("color", "violet"), ("description", "To the moon")]‖An array of (key, value) tuples.]])
        [[.await‖The request runs here, after it’s fully described.]]
        .assert_redirect();

    let project = Project::first_where(Project::name.eq("Rocket"))
        .await?
        [[.expect("project was created")‖first_where gives an Option. If it’s None, the test fails with this message.]];`),
        php: `public function test_creating_a_project_makes_you_its_owner(): void
{
    $user = User::factory()->create();

    $this->actingAs($user)
        ->post('/projects', ['name' => 'Rocket', 'color' => 'violet', 'description' => 'To the moon'])
        ->assertRedirect();

    $project = Project::where('name', 'Rocket')->firstOrFail();`,
    },
    {
        title: 'An iterator pipeline: ranges, closures and a value from match',
        path: 'src/reports.rs',
        pieces: parse(`pub async fn daily_throughput(project_ids: Builder) -> laravel::Result<Vec<ThroughputRow>> {
    let mut rows = throughput(project_ids).await?[[.into_iter().peekable()‖Go through the rows one by one, with the option to look at the next without taking it.]];
    let start = throughput_start();
    let mut running_total = 0;

    Ok([[(0..THROUGHPUT_DAYS)‖A range: 0 up to 14, not including 14. Nothing is built yet.]]
        [[.map(|offset| start.plus(offset.days()))‖Turn each number into a date. Lazy: runs only when collected.]]
        .map(|day| {
            let completed = match [[rows.next_if(|row| row.day == day)‖Take the next row only if it’s for this day.]] {
                Some(row) => {
                    [[running_total = row.running_total;‖The closure changes a variable outside it. That’s why running_total is mut.]]
                    row.completed
                }
                [[None => 0,‖No row for this day: nothing was completed.]]
            };

            [[ThroughputRow {‖A struct literal. day, instead of day: day, when the names match.]]
                day,
                completed,
                running_total,
            }
        })`),
    },
];

/** `entry` links to the Rust-only explanation. Symbols without one look familiar but read slightly differently. */
export const symbols: { symbol: string; read: string; example: string; entry?: string }[] = [
    { symbol: '&', read: 'lend it to read', example: 'show(&task)', entry: 'borrow-marks' },
    { symbol: '&mut', read: 'lend it to change', example: 'rename(&mut task)', entry: 'borrow-marks' },
    { symbol: '*', read: 'the value behind a reference', example: '*count += 1', entry: 'borrow-marks' },
    { symbol: '?', read: 'or leave with the error', example: 'save().await?', entry: 'question-mark' },
    { symbol: '::', read: 'of a type or module', example: 'Task::open()' },
    { symbol: '.', read: 'of a value', example: 'task.is_done()' },
    { symbol: '!', read: 'after a name: a macro. Before a value: not', example: 'vec![1, 2], !done', entry: 'macro' },
    { symbol: '#[…]', read: 'an instruction about the next item', example: '#[model]', entry: 'attribute' },
    { symbol: '<T>', read: 'filled in with a type', example: 'Vec<Task>' },
    { symbol: '::<T>', read: 'the same, chosen by hand', example: 'parse::<i64>()', entry: 'turbofish' },
    { symbol: "'a", read: 'how long a loan lasts', example: "&'a str", entry: 'static-lifetime' },
    { symbol: '|x|', read: 'a closure taking x', example: '|task| task.id', entry: 'closure' },
    { symbol: '->', read: 'returns', example: 'fn id() -> i64' },
    { symbol: '=>', read: 'in match: then', example: 'None => 0' },
    { symbol: '_', read: 'anything, I don’t need it', example: '_ => false' },
    { symbol: '..', read: 'a range, or “the rest”', example: '0..3, Done { .. }', entry: 'range' },
    { symbol: '()', read: 'nothing, as a value', example: 'Ok(())', entry: 'unit' },
    { symbol: 'x: T', read: 'x is a T (type after the name)', example: 'id: i64' },
    { symbol: ';', read: 'end it and throw the value away', example: 'save();', entry: 'last-line' },
    { symbol: 'dyn', read: 'type known only while running', example: 'Box<dyn Error>', entry: 'dyn-trait' },
    {
        symbol: 'impl',
        read: 'functions of a type; or “some type that…”',
        example: 'impl Task {',
        entry: 'impl-trait-for',
    },
    { symbol: '///', read: 'documentation for the next item', example: '/// The owner…' },
];
