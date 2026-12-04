/** Real code from the app, with every piece explained. Click a piece to read it. */
export interface Piece {
    text: string;
    note?: string;
}

export interface Decoded {
    title: string;
    path: string;
    pieces: Piece[];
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
];

export const symbols: { symbol: string; read: string; example: string }[] = [
    { symbol: '&', read: 'lend it to read', example: 'show(&task)' },
    { symbol: '&mut', read: 'lend it to change', example: 'rename(&mut task)' },
    { symbol: '*', read: 'the value behind a reference', example: '*count += 1' },
    { symbol: '?', read: 'or leave with the error', example: 'save().await?' },
    { symbol: '::', read: 'of a type or module', example: 'Task::open()' },
    { symbol: '.', read: 'of a value', example: 'task.is_done()' },
    { symbol: '!', read: 'after a name: a macro. Before a value: not', example: 'vec![1, 2], !done' },
    { symbol: '#[…]', read: 'an instruction about the next item', example: '#[model]' },
    { symbol: '<T>', read: 'filled in with a type', example: 'Vec<Task>' },
    { symbol: '::<T>', read: 'the same, chosen by hand', example: 'parse::<i64>()' },
    { symbol: "'a", read: 'how long a loan lasts', example: "&'a str" },
    { symbol: '|x|', read: 'a closure taking x', example: '|task| task.id' },
    { symbol: '->', read: 'returns', example: 'fn id() -> i64' },
    { symbol: '=>', read: 'in match: then', example: 'None => 0' },
    { symbol: '_', read: 'anything, I don’t need it', example: '_ => false' },
    { symbol: '..', read: 'a range, or “the rest”', example: '0..3, Done { .. }' },
    { symbol: '()', read: 'nothing, as a value', example: 'Ok(())' },
    { symbol: 'x: T', read: 'x is a T (type after the name)', example: 'id: i64' },
    { symbol: ';', read: 'end it and throw the value away', example: 'save();' },
    { symbol: 'dyn', read: 'type known only while running', example: 'Box<dyn Error>' },
    { symbol: 'impl', read: 'functions of a type; or “some type that…”', example: 'impl Task {' },
    { symbol: '///', read: 'documentation for the next item', example: '/// The owner…' },
];
