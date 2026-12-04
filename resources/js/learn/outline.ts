/** Apart from `course.ts` so the sidebar doesn't load every lesson. `src/routes/web.rs` has the same ids. */
export const outline = {
    syntax: 'Syntax: read any line',
    modules: 'Modules, crates and Cargo',
    running: 'How a program runs',
    memory: 'Values and memory',
    ownership: 'Ownership and borrowing',
    iterators: 'Iterators and closures',
    lifetimes: 'Lifetimes',
    types: 'Types as design',
    errors: 'Errors as values',
    traits: 'Traits and generics',
    macros: 'Macros, for reading',
    idioms: 'Idiomatic Rust',
    async: 'Async and shared state',
    testing: 'Testing',
    reading: 'Reading a codebase you didn’t write',
};

export const parts: { title: string; summary: string; lessons: (keyof typeof outline)[] }[] = [
    {
        title: 'Read it',
        summary: 'The marks, the files, and the machine behind them.',
        lessons: ['syntax', 'modules', 'running'],
    },
    {
        title: 'Who owns what',
        summary: 'The idea that’s really new.',
        lessons: ['memory', 'ownership', 'iterators', 'lifetimes'],
    },
    {
        title: 'Design with types',
        summary: 'What replaces null, exceptions and classes.',
        lessons: ['types', 'errors', 'traits', 'macros', 'idioms'],
    },
    { title: 'Many things at once', summary: 'Coming from the event loop.', lessons: ['async'] },
    {
        title: 'Check it',
        summary: 'Prove it works, and find your way in code nobody explained.',
        lessons: ['testing', 'reading'],
    },
];

export const lessonUrl = (id: string) => `/rust/${id}`;

/** Enough to read this app’s code. The course index can show only these. */
export const readerTrack: string[] = ['syntax', 'modules', 'running', 'ownership', 'errors', 'async'];

/** A suggested order at about 30 minutes a day, reader track first. */
export const weeks: { title: string; days: string[] }[] = [
    {
        title: 'Week 1: read the app',
        days: [
            'Syntax: Understand and Read. Decode two snippets in “Test yourself” mode.',
            'Modules, crates and Cargo. Follow three `use` lines to their files.',
            'How a program runs. Then the “Open a task” code tour.',
            'Ownership and borrowing: Understand and Predict.',
            'Errors as values. Then review: answer every recall question so far.',
        ],
    },
    {
        title: 'Week 2: the new ideas',
        days: [
            'Async and shared state, with the JavaScript comparisons.',
            'Values and memory, then the “Upload an attachment” tour.',
            'Iterators and closures. Rewrite one loop in the app as a chain, then restore it.',
            'Lifetimes, then Types as design.',
            'Traits and generics. Review whatever is due.',
        ],
    },
    {
        title: 'Week 3: write and check',
        days: [
            'Macros, for reading. Then the “A background export” tour.',
            'Idiomatic Rust: newtypes and `TryFrom`.',
            'Testing. Add one case to a table test in `tests/`.',
            'Reading a codebase you didn’t write: open the framework with `cargo doc --open`.',
            'Do the exercises you skipped, then the “Only in Rust” checks you got wrong.',
        ],
    },
];
