/** Apart from `course.ts` so the sidebar doesn't load every lesson. `src/routes/web.rs` has the same ids. */
export const outline = {
    syntax: 'Syntax: read any line',
    running: 'How a program runs',
    memory: 'Values and memory',
    ownership: 'Ownership and borrowing',
    lifetimes: 'Lifetimes',
    types: 'Types as design',
    errors: 'Errors as values',
    traits: 'Traits and generics',
    async: 'Async and shared state',
};

export const parts: { title: string; summary: string; lessons: (keyof typeof outline)[] }[] = [
    { title: 'Read it', summary: 'The marks, and the machine behind them.', lessons: ['syntax', 'running'] },
    { title: 'Who owns what', summary: 'The idea that’s really new.', lessons: ['memory', 'ownership', 'lifetimes'] },
    {
        title: 'Design with types',
        summary: 'What replaces null, exceptions and classes.',
        lessons: ['types', 'errors', 'traits'],
    },
    { title: 'Many things at once', summary: 'Coming from the event loop.', lessons: ['async'] },
];

export const lessonUrl = (id: string) => `/rust/${id}`;
