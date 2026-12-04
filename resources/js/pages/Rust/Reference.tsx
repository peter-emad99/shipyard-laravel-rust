import { Check, Eye, Lightbulb, ShieldCheck, UserCheck } from 'lucide-react';
import { useState } from 'react';

import { PageHeader } from '@/components/PageHeader';
import { PageLink } from '@/components/PageLink';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Code } from '@/learn/Code';
import { renderInlineCode } from '@/learn/CodeDrawer';
import { ConceptCard } from '@/learn/ConceptCard';
import { course } from '@/learn/course';
import { RustOnlyList } from '@/learn/RustOnlyList';
import { Symbols } from '@/learn/Symbols';
import { highlight } from '@/learn/highlight';
import {
    chapters,
    compilerChecks,
    compilerMessages,
    concepts,
    type Exercise,
    exercises,
    language,
    walkthrough,
    yourChecks,
} from '@/learn/language';

const sections = [
    { id: 'symbols', title: 'Symbols' },
    { id: 'rust-only', title: 'Only in Rust' },
    { id: 'checks', title: 'What to check' },
    ...chapters.map(({ id, title }) => ({ id, title })),
    { id: 'walkthrough', title: 'Read a function' },
    { id: 'review', title: 'Review practice' },
    { id: 'messages', title: 'Compiler messages' },
];

export default function RustReference() {
    return (
        <>
            <PageHeader
                title={`${language.name} reference`}
                description={<span className="block max-w-3xl">{language.intro}</span>}
                actions={
                    <div className="flex flex-wrap gap-2">
                        <Button
                            variant="outline"
                            nativeButton={false}
                            render={<a href={language.book.href} target="_blank" rel="noreferrer" />}
                        >
                            {language.book.label}
                        </Button>
                        <Button nativeButton={false} render={<PageLink href="/rust" />}>
                            <Lightbulb /> {course.title}
                        </Button>
                    </div>
                }
            />

            <nav aria-label="On this page" className="flex flex-wrap gap-2">
                {sections.map(({ id, title }, index) => (
                    <Button key={id} variant="outline" size="sm" nativeButton={false} render={<a href={`#${id}`} />}>
                        <span className="text-muted-foreground tabular-nums">{index + 1}</span> {title}
                    </Button>
                ))}
            </nav>

            <Section id="symbols" title="Symbols" summary="Every mark you’ll meet, and how to read it aloud.">
                <Symbols />
            </Section>

            <Section
                id="rust-only"
                title="Only in Rust"
                summary="Syntax PHP and JavaScript don’t have, each with a line from this app and a question to check yourself."
            >
                <RustOnlyList />
            </Section>

            <Section
                id="checks"
                title="What to check"
                summary="What the compiler has already proved, and what’s left for you."
            >
                <div className="grid gap-3 md:grid-cols-2">
                    <Checks icon={ShieldCheck} title="The compiler checks" items={compilerChecks} />
                    <Checks icon={UserCheck} title="You still check" items={yourChecks} />
                </div>
            </Section>

            {chapters.map((chapter) => (
                <Section key={chapter.id} id={chapter.id} title={chapter.title} summary={chapter.summary}>
                    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
                        {chapter.concepts.map((concept) => (
                            <ConceptCard key={concept.id} concept={concept} />
                        ))}
                    </div>
                </Section>
            ))}

            <Section
                id="walkthrough"
                title={walkthrough.title}
                summary={`The lines of \`store\` in \`${walkthrough.path}\` that use the ideas above.`}
            >
                <ol className="overflow-hidden rounded-xl border bg-card shadow-sm">
                    {walkthrough.lines.map((line) => (
                        <li key={line.code} className="grid grid-cols-1 border-b last:border-b-0 lg:grid-cols-2">
                            <pre className="min-w-0 overflow-x-auto bg-zinc-950 p-3 text-xs leading-relaxed text-zinc-100">
                                <code>{highlight(line.code, language.code)}</code>
                            </pre>
                            <p className="p-3 text-sm text-muted-foreground">{renderInlineCode(line.note)}</p>
                        </li>
                    ))}
                </ol>
            </Section>

            <Section
                id="review"
                title="Review practice"
                summary="Short pieces an AI could write. Each one looks fine at first. Decide for yourself, then open the answer."
            >
                <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
                    {exercises.map((exercise) => (
                        <ExerciseCard key={exercise.title} exercise={exercise} />
                    ))}
                </div>
            </Section>

            <Section
                id="messages"
                title="Compiler messages"
                summary="The ones you’ll meet most. The compiler usually suggests a fix; this is what it means."
            >
                <div className="rounded-xl border bg-card shadow-sm">
                    <Table className="min-w-[720px]">
                        <TableHeader>
                            <TableRow>
                                <TableHead className="pl-4">Message</TableHead>
                                <TableHead>What it means</TableHead>
                                <TableHead>Usual fix</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {compilerMessages.map((row) => (
                                <TableRow key={row.message} className="*:whitespace-normal">
                                    <TableCell className="pl-4 font-mono text-xs">{row.message}</TableCell>
                                    <TableCell className="text-muted-foreground">
                                        {renderInlineCode(row.meaning)}
                                    </TableCell>
                                    <TableCell className="text-muted-foreground">{renderInlineCode(row.fix)}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </Section>

            <p className="text-xs text-muted-foreground">
                {concepts.length} concepts. The short examples are for illustration; “See it in this app” shows the real
                source.
            </p>
        </>
    );
}

function Section({
    id,
    title,
    summary,
    children,
}: {
    id: string;
    title: string;
    summary: string;
    children: React.ReactNode;
}) {
    return (
        <section id={id} className="grid scroll-mt-20 grid-cols-1 gap-3">
            <div>
                <h2 className="text-lg font-semibold">{title}</h2>
                <p className="max-w-3xl text-sm text-muted-foreground">{renderInlineCode(summary)}</p>
            </div>
            {children}
        </section>
    );
}

function Checks({ icon: Icon, title, items }: { icon: typeof Check; title: string; items: string[] }) {
    return (
        <div className="rounded-xl border bg-card p-4 shadow-sm">
            <h3 className="flex items-center gap-2 font-medium">
                <Icon className="size-4 text-violet-600" /> {title}
            </h3>
            <ul className="mt-2 grid gap-1 text-sm text-muted-foreground">
                {items.map((item) => (
                    <li key={item} className="flex gap-2">
                        <Check className="mt-0.5 size-4 shrink-0" />
                        <span>{renderInlineCode(item)}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

function ExerciseCard({ exercise }: { exercise: Exercise }) {
    const [open, setOpen] = useState(false);

    return (
        <article className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm">
            <h3 className="font-medium">{exercise.title}</h3>
            <Code code={exercise.code} />
            <p className="text-sm">{renderInlineCode(exercise.question)}</p>
            {open ? (
                <p className="rounded-lg bg-muted/50 p-3 text-sm">{renderInlineCode(exercise.answer)}</p>
            ) : (
                <Button variant="outline" size="sm" className="self-start" onClick={() => setOpen(true)}>
                    <Eye /> Show the answer
                </Button>
            )}
        </article>
    );
}
