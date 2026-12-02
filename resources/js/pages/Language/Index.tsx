import { Check, Code2, Eye, GraduationCap, ShieldCheck, UserCheck } from 'lucide-react';
import { useState } from 'react';

import { PageHeader } from '@/components/PageHeader';
import { PageLink } from '@/components/PageLink';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CodeBlock, renderInlineCode } from '@/learn/CodeDrawer';
import { highlight } from '@/learn/highlight';
import {
    chapters,
    compilerChecks,
    compilerMessages,
    type Concept,
    concepts,
    type Exercise,
    exercises,
    language,
    mindset,
    walkthrough,
    yourChecks,
} from '@/learn/language';

const sections = [
    { id: 'mindset', title: 'How it thinks' },
    ...chapters.map(({ id, title }) => ({ id, title })),
    { id: 'walkthrough', title: 'Read a function' },
    { id: 'review', title: 'Review practice' },
    { id: 'messages', title: 'Compiler messages' },
];

export default function LanguageIndex() {
    return (
        <>
            <PageHeader
                title={`${language.name} basics`}
                description={<span className="block max-w-3xl">{language.intro}</span>}
                actions={
                    <div className="flex flex-wrap gap-2">
                        <Button asChild variant="outline">
                            <a href={language.book.href} target="_blank" rel="noreferrer">
                                {language.book.label}
                            </a>
                        </Button>
                        <Button asChild>
                            <PageLink href="/learn">
                                <GraduationCap /> Learning hub
                            </PageLink>
                        </Button>
                    </div>
                }
            />

            <nav aria-label="On this page" className="flex flex-wrap gap-2">
                {sections.map(({ id, title }, index) => (
                    <Button key={id} asChild variant="outline" size="sm">
                        <a href={`#${id}`}>
                            <span className="text-muted-foreground tabular-nums">{index + 1}</span> {title}
                        </a>
                    </Button>
                ))}
            </nav>

            <Section id="mindset" title="How it thinks" summary="Six ideas to know before reading any code.">
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {mindset.map((item) => (
                        <div
                            key={item.title}
                            className="grid content-start gap-1 rounded-xl border bg-card p-4 shadow-sm"
                        >
                            <h3 className="font-medium">{renderInlineCode(item.title)}</h3>
                            <p className="text-sm text-muted-foreground">{renderInlineCode(item.text)}</p>
                        </div>
                    ))}
                </div>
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

function ConceptCard({ concept }: { concept: Concept }) {
    const [open, setOpen] = useState(false);

    return (
        <article id={concept.id} className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm">
            <div>
                <h3 className="font-medium">{concept.title}</h3>
                <p className="text-sm">{renderInlineCode(concept.idea)}</p>
            </div>
            <Code code={concept.example} />
            <ul className="grid list-disc gap-1 pl-5 text-sm text-muted-foreground">
                {concept.explain.map((line) => (
                    <li key={line}>{renderInlineCode(line)}</li>
                ))}
            </ul>
            <p className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">Coming from PHP: </span>
                {renderInlineCode(concept.php)}
            </p>
            <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">
                <p className="font-medium">When reviewing</p>
                <ul className="grid list-disc gap-1 pl-5">
                    {concept.check.map((line) => (
                        <li key={line}>{renderInlineCode(line)}</li>
                    ))}
                </ul>
            </div>
            <Button
                variant="outline"
                size="sm"
                className="self-start"
                aria-expanded={open}
                onClick={() => setOpen(!open)}
            >
                <Code2 /> {open ? 'Hide the app’s code' : 'See it in this app'}
            </Button>
            {open && <CodeBlock codeRef={concept.ref} />}
        </article>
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

function Code({ code }: { code: string }) {
    return (
        <pre className="overflow-x-auto rounded-lg bg-zinc-950 p-3 text-xs leading-relaxed text-zinc-100">
            <code>{highlight(code, language.code)}</code>
        </pre>
    );
}
