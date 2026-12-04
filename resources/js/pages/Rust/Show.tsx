import { router, usePage } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, BookOpen, CircleCheck, Copy, Eye, List } from 'lucide-react';
import { useEffect, useState } from 'react';

import { PageHeader } from '@/components/PageHeader';
import { PageLink } from '@/components/PageLink';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { behaviour } from '@/learn/behaviour';
import { Code } from '@/learn/Code';
import { CodeBlock, renderInlineCode } from '@/learn/CodeDrawer';
import { CompareTable } from '@/learn/CompareTable';
import { ConceptCard } from '@/learn/ConceptCard';
import { type Box, course, type Diagram, type Lesson, lessons } from '@/learn/course';
import { DecoderPicker } from '@/learn/Decoder';
import { concepts } from '@/learn/language';
import { lessonUrl, outline } from '@/learn/outline';
import { Predict } from '@/learn/Predict';
import { sessionNote, statuses, useProgress } from '@/learn/progress';
import { RustOnlyList } from '@/learn/RustOnlyList';
import { StatusIcon } from '@/learn/StatusIcon';
import { stories } from '@/learn/stories';
import { topicsUsing } from '@/learn/hubLinks';
import { useLearning } from '@/learn/LearningContext';
import { topicById } from '@/learn/registry';
import { Symbols } from '@/learn/Symbols';
import { useUrlTab } from '@/learn/useUrlTab';
import { cn } from 'cn';

const stages = [
    { id: 'understand', title: 'Understand' },
    { id: 'read', title: 'Read' },
    { id: 'predict', title: 'Predict' },
    { id: 'write', title: 'Write' },
] as const;

type Stage = (typeof stages)[number]['id'];
const stageIds = stages.map(({ id }) => id);

/** The sections of each tab, for the “On this page” list. */
function sectionsOf(stage: Stage, lesson: Lesson): { id: string; title: string }[] {
    switch (stage) {
        case 'understand':
            return [
                { id: 'php', title: 'From PHP' },
                { id: 'why', title: 'Why Rust differs' },
                { id: 'picture', title: 'Picture it' },
                { id: 'compare', title: 'Next to what you know' },
            ];
        case 'read':
            return [
                ...(lesson.id === 'syntax'
                    ? [
                          { id: 'decode', title: 'Real code' },
                          { id: 'symbols', title: 'Symbols' },
                          { id: 'rust-only', title: 'Only in Rust' },
                      ]
                    : []),
                { id: 'ideas', title: 'The ideas' },
                { id: 'broken', title: 'Broken code' },
                ...(stories[lesson.id]?.length ? [{ id: 'stories', title: 'In production' }] : []),
                { id: 'pieces', title: 'The pieces' },
                { id: 'app', title: 'Put together' },
                ...(topicsUsing(lesson.id).length ? [{ id: 'hub', title: 'Where the app uses it' }] : []),
            ];
        case 'predict':
            return [
                { id: 'predictions', title: 'What will it do?' },
                { id: 'recall', title: 'From memory' },
            ];
        case 'write':
            return [{ id: 'practice', title: 'Write it yourself' }];
    }
}

/** Each lesson has its own route, so the URL says which one this is. */
export default function RustShow() {
    const { url } = usePage();
    const index = Math.max(
        0,
        lessons.findIndex((lesson) => lessonUrl(lesson.id) === url.split(/[?#]/)[0]),
    );
    const lesson = lessons[index];

    // The key starts every lesson with its answers closed and its picture at the first step.
    return <LessonPage key={lesson.id} lesson={lesson} index={index} />;
}

function LessonPage({ lesson, index }: { lesson: Lesson; index: number }) {
    const [stage, setStage] = useUrlTab<Stage>(stageIds, 'understand');
    const [listOpen, setListOpen] = useState(false);
    const { visit } = useProgress();
    const previous = lessons[index - 1];
    const next = lessons[index + 1];
    const nextStage = stages[stages.findIndex(({ id }) => id === stage) + 1];
    const { compare, predict } = behaviour[lesson.id];

    useEffect(() => visit(lesson.id, stage), [visit, lesson.id, stage]);

    // Alt+← and Alt+→ move between lessons, as in a book reader.
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (!event.altKey || event.metaKey || event.ctrlKey) return;
            const target = event.key === 'ArrowLeft' ? previous : event.key === 'ArrowRight' ? next : undefined;
            if (!target) return;
            event.preventDefault();
            router.visit(lessonUrl(target.id));
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [previous, next]);

    return (
        <>
            <PageHeader
                title={`${index + 1}. ${lesson.title}`}
                description={<span className="block max-w-3xl">{renderInlineCode(lesson.intro)}</span>}
                actions={
                    <>
                        <Button variant="outline" className="lg:hidden" onClick={() => setListOpen(true)}>
                            <List /> All lessons
                        </Button>
                        <Button
                            variant="outline"
                            className="hidden lg:inline-flex"
                            nativeButton={false}
                            render={<PageLink href="/rust" />}
                        >
                            All lessons
                        </Button>
                    </>
                }
            />
            <LessonSheet open={listOpen} onOpenChange={setListOpen} current={lesson.id} />

            <p className="rounded-xl border border-violet-200 bg-violet-50 p-4 text-sm text-violet-950 dark:border-violet-900 dark:bg-violet-950/40 dark:text-violet-100">
                <span className="font-medium">Ask while reading any code: </span>
                {lesson.question}
            </p>

            <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_11rem]">
                <Tabs
                    value={stage}
                    onValueChange={(value: string) => setStage(value as Stage)}
                    className="min-w-0 gap-6"
                >
                    <TabsList className="w-full max-w-xl">
                        {stages.map(({ id, title }, position) => (
                            <TabsTrigger key={id} value={id}>
                                {position + 1}. {title}
                            </TabsTrigger>
                        ))}
                    </TabsList>
                    <TabsContent value="understand" className="grid grid-cols-1 gap-6">
                        <Section id="php" title="What you know from PHP">
                            <Code code={lesson.php.code} language="php" />
                            <p className="max-w-3xl text-sm text-muted-foreground">
                                {renderInlineCode(lesson.php.note)}
                            </p>
                        </Section>
                        <Section id="why" title="Why Rust does it differently">
                            <ul className="grid max-w-3xl list-disc gap-2 pl-5 text-sm">
                                {lesson.why.map((line) => (
                                    <li key={line}>{renderInlineCode(line)}</li>
                                ))}
                            </ul>
                        </Section>
                        <Section id="picture" title={`Picture it: ${lesson.diagram.caption}`}>
                            <Stepper diagram={lesson.diagram} />
                        </Section>
                        <Section id="compare" title="Next to what you know">
                            <CompareTable rows={compare} />
                        </Section>
                    </TabsContent>
                    <TabsContent value="read" className="grid grid-cols-1 gap-6">
                        {lesson.id === 'syntax' && (
                            <>
                                <Section id="decode" title="Real code: click any underlined piece">
                                    <DecoderPicker />
                                </Section>
                                <Section id="symbols" title="Symbols, read aloud">
                                    <Symbols />
                                </Section>
                                <Section id="rust-only" title="Only in Rust: syntax PHP and JavaScript don’t have">
                                    <p className="max-w-3xl text-sm text-muted-foreground">
                                        Ordered by how often it appears in this app. Open any entry to compare it with
                                        PHP and JavaScript and check yourself. Every Rust code block in the course lists
                                        the Rust-only marks it uses, linked here.
                                    </p>
                                    <RustOnlyList />
                                </Section>
                            </>
                        )}
                        <Section id="ideas" title="The ideas">
                            {lesson.parts.map((part) => (
                                <article
                                    key={part.title}
                                    className="grid grid-cols-1 items-start gap-4 rounded-xl border bg-card p-4 shadow-sm lg:grid-cols-2"
                                >
                                    <div className="grid gap-2">
                                        <h3 className="font-medium">{renderInlineCode(part.title)}</h3>
                                        {part.text.map((line) => (
                                            <p key={line} className="text-sm text-muted-foreground">
                                                {renderInlineCode(line)}
                                            </p>
                                        ))}
                                    </div>
                                    {part.code && <Code code={part.code} />}
                                </article>
                            ))}
                        </Section>
                        <Section id="broken" title="Broken code: what’s wrong, and why?">
                            <Code code={lesson.broken.code} />
                            <Reveal label="Show the compiler’s message">
                                <Code code={lesson.broken.error} language="text" />
                                <p className="max-w-3xl text-sm">{renderInlineCode(lesson.broken.meaning)}</p>
                                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                                    {lesson.fixes.map((fix) => (
                                        <div
                                            key={fix.title}
                                            className="grid content-start gap-2 rounded-xl border bg-card p-4 shadow-sm"
                                        >
                                            <h3 className="font-medium">{fix.title}</h3>
                                            <Code code={fix.code} />
                                            <p className="text-sm text-muted-foreground">
                                                {renderInlineCode(fix.when)}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </Reveal>
                        </Section>
                        {stories[lesson.id]?.length ? (
                            <Section id="stories" title="In production: how it goes wrong">
                                <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
                                    {stories[lesson.id].map((story) => (
                                        <article
                                            key={story.title}
                                            className="grid content-start gap-2 rounded-xl border bg-card p-4 shadow-sm"
                                        >
                                            <h3 className="font-medium">{story.title}</h3>
                                            <p className="text-sm text-muted-foreground">
                                                {renderInlineCode(story.story)}
                                            </p>
                                            <p className="text-sm font-medium">When you review code, ask:</p>
                                            <ul className="grid list-disc gap-1 pl-5 text-sm text-muted-foreground">
                                                {story.ask.map((question) => (
                                                    <li key={question}>{renderInlineCode(question)}</li>
                                                ))}
                                            </ul>
                                        </article>
                                    ))}
                                </div>
                            </Section>
                        ) : null}
                        <Section id="pieces" title="The pieces, with this app’s code">
                            <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
                                {concepts
                                    .filter((concept) => lesson.concepts.includes(concept.id))
                                    .map((concept) => (
                                        <ConceptCard key={concept.id} concept={concept} lesson={lesson.id} />
                                    ))}
                            </div>
                        </Section>
                        <Section id="app" title="Put together">
                            <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
                                {lesson.app.map((ref) => (
                                    <CodeBlock key={`${ref.path}${ref.anchor}`} codeRef={ref} />
                                ))}
                            </div>
                        </Section>
                        <HubTopics lesson={lesson.id} />
                    </TabsContent>
                    <TabsContent value="predict" className="grid grid-cols-1 gap-6">
                        <Section id="predictions" title="What will it do?">
                            <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
                                {predict.map((prediction) => (
                                    <Predict key={prediction.code} prediction={prediction} />
                                ))}
                            </div>
                        </Section>
                        <Section id="recall" title="Answer from memory">
                            <div className="grid gap-3">
                                {lesson.recall.map((item) => (
                                    <article
                                        key={item.question}
                                        className="grid justify-items-start gap-2 rounded-xl border bg-card p-4 shadow-sm"
                                    >
                                        <h3 className="text-sm font-medium">{renderInlineCode(item.question)}</h3>
                                        <Reveal label="Show the answer">
                                            <p className="text-sm text-muted-foreground">
                                                {renderInlineCode(item.answer)}
                                            </p>
                                        </Reveal>
                                    </article>
                                ))}
                            </div>
                        </Section>
                    </TabsContent>
                    <TabsContent value="write" className="grid grid-cols-1 gap-6">
                        <Section id="practice" title="Write it yourself">
                            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
                                <article className="grid gap-3 rounded-xl border bg-card p-4 shadow-sm">
                                    <h3 className="font-medium">Exercises</h3>
                                    <ol className="grid list-decimal gap-1 pl-5 text-sm text-muted-foreground">
                                        {lesson.practice.map((task) => (
                                            <li key={task}>{renderInlineCode(task)}</li>
                                        ))}
                                    </ol>
                                    <Code
                                        language="text"
                                        code={`cd learn-rust\ncargo test --test ${lesson.id}\ncargo test --test ${lesson.id}_fix`}
                                    />
                                    <div className="flex flex-wrap gap-2">
                                        <EditorLink path={`learn-rust/tests/${lesson.id}.rs`} />
                                        <EditorLink path={`learn-rust/tests/${lesson.id}_fix.rs`} />
                                    </div>
                                </article>
                                <article className="grid gap-3 rounded-xl border bg-card p-4 shadow-sm">
                                    <h3 className="font-medium">Then in the app: {lesson.change.title}</h3>
                                    <ol className="grid list-decimal gap-1 pl-5 text-sm text-muted-foreground">
                                        {lesson.change.steps.map((step) => (
                                            <li key={step}>{renderInlineCode(step)}</li>
                                        ))}
                                    </ol>
                                    <div>
                                        <EditorLink path={lesson.change.path} />
                                    </div>
                                </article>
                            </div>
                            <Tutor lesson={lesson} />
                            <div className="flex flex-wrap gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    nativeButton={false}
                                    render={<a href={lesson.book.href} target="_blank" rel="noreferrer" />}
                                >
                                    <BookOpen /> {lesson.book.label}
                                </Button>
                            </div>
                        </Section>
                    </TabsContent>
                </Tabs>
                <nav aria-label="On this page" className="sticky top-4 hidden gap-1 text-sm xl:grid">
                    <p className="px-2 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                        On this page
                    </p>
                    {sectionsOf(stage, lesson).map(({ id, title }) => (
                        <a
                            key={id}
                            href={`#${id}`}
                            className="rounded-md px-2 py-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                        >
                            {title}
                        </a>
                    ))}
                </nav>
            </div>

            {nextStage && (
                <Button
                    className="justify-self-start"
                    onClick={() => {
                        setStage(nextStage.id);
                        window.scrollTo({ top: 0 });
                    }}
                >
                    Next: {nextStage.title} <ArrowRight />
                </Button>
            )}

            <ProgressPanel lesson={lesson} next={next} />

            <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
                {previous ? (
                    <Button variant="outline" nativeButton={false} render={<PageLink href={lessonUrl(previous.id)} />}>
                        <ArrowLeft /> {previous.title}
                    </Button>
                ) : (
                    <span />
                )}
                <span />
                {next ? (
                    <Button variant="outline" nativeButton={false} render={<PageLink href={lessonUrl(next.id)} />}>
                        {next.title} <ArrowRight />
                    </Button>
                ) : (
                    <span />
                )}
            </div>
        </>
    );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
    return (
        <section id={id} className="grid scroll-mt-20 grid-cols-1 gap-3">
            <h2 className="text-lg font-semibold">{title}</h2>
            {children}
        </section>
    );
}

const boxStyles: Record<Box['kind'], string> = {
    owner: 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40',
    loan: 'border-dashed border-sky-500 bg-sky-50 dark:bg-sky-950/40',
    gone: 'border-dashed border-rose-400 bg-rose-50 text-muted-foreground line-through dark:bg-rose-950/30',
    plain: 'bg-background',
};

function Stepper({ diagram }: { diagram: Diagram }) {
    const [current, setCurrent] = useState(0);
    const step = diagram.steps[current];

    return (
        <div className="grid grid-cols-1 gap-3 rounded-xl border bg-card p-4 shadow-sm">
            <Code code={step.code} />
            <div className="grid min-h-44 grid-cols-1 gap-3 sm:auto-cols-fr sm:grid-flow-col">
                {step.columns.map((column) => (
                    <div key={column.title} className="grid content-start gap-2 rounded-lg bg-muted/50 p-3">
                        <p className="text-xs font-medium text-muted-foreground">{column.title}</p>
                        {column.boxes.map((box, index) => (
                            <div
                                key={index}
                                className={cn('rounded-md border-2 px-3 py-1.5 font-mono text-xs', boxStyles[box.kind])}
                            >
                                <span className="font-semibold">{box.name}</span>
                                {box.value && `: ${box.value}`}
                            </div>
                        ))}
                        {column.boxes.length === 0 && <p className="text-xs text-muted-foreground">Nothing</p>}
                    </div>
                ))}
            </div>
            <p className="min-h-10 text-sm" aria-live="polite">
                {renderInlineCode(step.note)}
            </p>
            <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" disabled={current === 0} onClick={() => setCurrent(current - 1)}>
                    <ArrowLeft /> Back
                </Button>
                <Button
                    size="sm"
                    disabled={current === diagram.steps.length - 1}
                    onClick={() => setCurrent(current + 1)}
                >
                    Next <ArrowRight />
                </Button>
                <span className="text-xs text-muted-foreground tabular-nums">
                    Step {current + 1} of {diagram.steps.length}
                </span>
            </div>
        </div>
    );
}

function Reveal({ label, children }: { label: string; children: React.ReactNode }) {
    const [open, setOpen] = useState(false);

    if (open) return <>{children}</>;

    return (
        <Button variant="outline" size="sm" className="justify-self-start" onClick={() => setOpen(true)}>
            <Eye /> {label}
        </Button>
    );
}

function Tutor({ lesson }: { lesson: Lesson }) {
    const [copied, setCopied] = useState(false);
    const prompt = course.tutor.replace('{title}', lesson.title);

    const copy = () => {
        void navigator.clipboard?.writeText(prompt).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        });
    };

    return (
        <div className="grid gap-2 rounded-xl border bg-muted/50 p-4">
            <h3 className="text-sm font-medium">Stuck for 15 minutes? Ask an agent like this</h3>
            <p className="text-sm text-muted-foreground">{prompt}</p>
            <Button variant="outline" size="sm" className="justify-self-start" onClick={copy}>
                <Copy /> {copied ? 'Copied' : 'Copy'}
            </Button>
        </div>
    );
}

function EditorLink({ path }: { path: string }) {
    return (
        <Button
            variant="outline"
            size="sm"
            className="font-mono text-xs"
            nativeButton={false}
            render={<a href={`vscode://file/${__PROJECT_ROOT__}/${path}`} />}
        >
            {path}
        </Button>
    );
}

/** Where you are with this lesson: status, how sure you feel, and the idea in your own words. */
function ProgressPanel({ lesson, next }: { lesson: Lesson; next?: Lesson }) {
    const { progress, status, update } = useProgress();
    const saved = progress.lessons[lesson.id];
    const [note, setNote] = useState<string | null>(null);
    const current = status(lesson.id);

    return (
        <section
            id="progress"
            className="grid grid-cols-1 gap-4 rounded-xl border bg-card p-4 shadow-sm lg:grid-cols-[1fr_1fr]"
        >
            <div className="grid content-start gap-3">
                <h2 className="flex items-center gap-2 font-medium">
                    <StatusIcon status={current} /> Your progress
                </h2>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Status">
                    {statuses
                        .filter(({ id }) => id !== 'new')
                        .map(({ id, label }) => (
                            <Button
                                key={id}
                                size="sm"
                                variant={current === id ? 'default' : 'outline'}
                                aria-pressed={current === id}
                                onClick={() => update(lesson.id, { status: id })}
                            >
                                {label}
                            </Button>
                        ))}
                </div>
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Confidence">
                    <span className="mr-1 text-sm text-muted-foreground">How sure are you?</span>
                    {[1, 2, 3, 4, 5].map((level) => (
                        <Button
                            key={level}
                            size="icon-sm"
                            variant={saved?.confidence === level ? 'default' : 'outline'}
                            aria-pressed={saved?.confidence === level}
                            aria-label={`Confidence ${level} of 5`}
                            onClick={() => update(lesson.id, { confidence: level })}
                        >
                            {level}
                        </Button>
                    ))}
                </div>
                <div className="flex flex-wrap gap-2">
                    {next ? (
                        <Button
                            onClick={() => {
                                update(lesson.id, { status: 'mastered' });
                                router.visit(lessonUrl(next.id));
                            }}
                        >
                            <CircleCheck /> Mark mastered &amp; next
                        </Button>
                    ) : (
                        <Button onClick={() => update(lesson.id, { status: 'mastered' })}>
                            <CircleCheck /> Mark mastered
                        </Button>
                    )}
                    <CopyNote text={sessionNote(progress, lesson.id)} />
                </div>
                <p className="text-xs text-muted-foreground">
                    Saved in this browser. Confidence 3 or less brings a mastered lesson back for review. Alt+← and
                    Alt+→ move between lessons.
                </p>
            </div>
            <label className="grid content-start gap-2">
                <span className="text-sm font-medium">Teach it back</span>
                <span className="text-xs text-muted-foreground">
                    Without looking: explain “{lesson.title}” in three sentences, as if to a PHP colleague.
                </span>
                <Textarea
                    rows={5}
                    value={note ?? saved?.note ?? ''}
                    onChange={(event) => setNote(event.target.value)}
                    onBlur={() => note !== null && update(lesson.id, { note })}
                    placeholder="In Rust, every value has one owner…"
                />
            </label>
        </section>
    );
}

function CopyNote({ text }: { text: string }) {
    const [copied, setCopied] = useState(false);
    return (
        <Button
            variant="outline"
            onClick={() =>
                void navigator.clipboard?.writeText(text).then(() => {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                })
            }
        >
            <Copy /> {copied ? 'Copied' : 'Copy as session note'}
        </Button>
    );
}

/** On small screens the sidebar is hidden, so the lesson list opens as a sheet. */
function LessonSheet({
    open,
    onOpenChange,
    current,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    current: string;
}) {
    const { status } = useProgress();
    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent side="left" className="w-80">
                <SheetHeader>
                    <SheetTitle>Learn Rust</SheetTitle>
                </SheetHeader>
                <ol className="grid gap-1 px-4">
                    {Object.entries(outline).map(([id, title], position) => (
                        <li key={id}>
                            <PageLink
                                href={lessonUrl(id)}
                                onClick={() => onOpenChange(false)}
                                aria-current={id === current ? 'page' : undefined}
                                className={cn(
                                    'flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent',
                                    id === current && 'bg-accent font-medium',
                                )}
                            >
                                <span className="w-5 text-muted-foreground tabular-nums">{position + 1}</span>
                                <span className="flex-1">{title}</span>
                                <StatusIcon status={status(id)} />
                            </PageLink>
                        </li>
                    ))}
                    <li>
                        <PageLink href="/rust" className="block rounded-md px-2 py-1.5 text-sm hover:bg-accent">
                            Course overview
                        </PageLink>
                    </li>
                    <li>
                        <PageLink href="/rust/tours" className="block rounded-md px-2 py-1.5 text-sm hover:bg-accent">
                            Code tours
                        </PageLink>
                    </li>
                    <li>
                        <PageLink
                            href="/rust/reference"
                            className="block rounded-md px-2 py-1.5 text-sm hover:bg-accent"
                        >
                            Reference
                        </PageLink>
                    </li>
                </ol>
            </SheetContent>
        </Sheet>
    );
}

/** The Learning hub topics that rely on this lesson. Each opens the topic’s code. */
function HubTopics({ lesson }: { lesson: string }) {
    const { open } = useLearning();
    const ids = topicsUsing(lesson);
    if (ids.length === 0) return null;

    return (
        <Section id="hub" title="Where the app uses it">
            <p className="max-w-3xl text-sm text-muted-foreground">
                Features of this app that lean on this lesson. Open one to read its code with what you just learned.
            </p>
            <div className="flex flex-wrap gap-2">
                {ids.map((id) => (
                    <Button key={id} variant="outline" size="sm" onClick={() => open(id)}>
                        {topicById.get(id)?.title ?? id}
                    </Button>
                ))}
            </div>
        </Section>
    );
}
