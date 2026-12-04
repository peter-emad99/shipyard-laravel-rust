import { Link } from '@inertiajs/react';
import { BookOpen, Check, Copy, ExternalLink, FileCode2 } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';

import { hubLessons } from './hubLinks';
import { lessonUrl, outline } from './outline';
import { SyntaxChips } from './SyntaxChips';
import { highlight } from './highlight';
import { type Lesson, lessons } from './lessons';
import { topicById, type Topic } from './registry';
import { type CodeRef, extractSnippet, languageOf, loadSource, type Snippet } from './source';

/**
 * Learning drawers are reading panes for code, so they get most of the screen. The sheet caps its
 * right side at `sm:max-w-sm` with a `data-[side=right]` variant, so the override uses the same one.
 */
export const learningDrawer = 'gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-[min(72rem,92vw)]';

export function CodeDrawer({ topicId, onClose }: { topicId: string | null; onClose: () => void }) {
    const topic = topicId ? topicById.get(topicId) : undefined;

    return (
        <Sheet open={topic !== undefined} onOpenChange={(open) => !open && onClose()}>
            <SheetContent className={learningDrawer}>
                {topic && (
                    <>
                        <SheetHeader className="border-b px-6 py-4">
                            <SheetDescription className="text-xs font-medium tracking-wide text-violet-600 uppercase dark:text-violet-300">
                                How it's built · {topic.area}
                            </SheetDescription>
                            <SheetTitle className="text-lg">{topic.title}</SheetTitle>
                        </SheetHeader>
                        <div className="grid min-h-0 flex-1 content-start gap-6 overflow-y-auto px-6 py-5">
                            <TopicSummary topic={topic} />
                            {lessons[topic.id] && <QueryLesson lesson={lessons[topic.id]} />}
                            {topic.refs.map((ref) => (
                                <CodeBlock key={`${ref.path}:${ref.anchor}:${ref.nth ?? 1}`} codeRef={ref} />
                            ))}
                            <p className="text-xs text-muted-foreground">
                                Snippets are read from the running app's real source files.{' '}
                                <Link href="/learn" className="underline" onClick={onClose}>
                                    See every feature in the Learning hub →
                                </Link>
                            </p>
                        </div>
                    </>
                )}
            </SheetContent>
        </Sheet>
    );
}

/** Walks through a query in plain words: the question it answers, each step, and what to change. */
export function QueryLesson({ lesson }: { lesson: Lesson }) {
    return (
        <section className="grid gap-4 rounded-lg border bg-muted/30 p-4 text-sm">
            <div>
                <h3 className="text-xs font-semibold text-muted-foreground">The question it answers</h3>
                <p className="font-medium">{renderInlineCode(lesson.question)}</p>
            </div>
            <div className="grid gap-1.5">
                <h3 className="text-xs font-semibold text-muted-foreground">How it works, step by step</h3>
                <ol className="grid list-decimal gap-1.5 pl-5">
                    {lesson.steps.map((step) => (
                        <li key={step}>{renderInlineCode(step)}</li>
                    ))}
                </ol>
            </div>
            <div className="grid gap-1.5">
                <h3 className="text-xs font-semibold text-muted-foreground">Roughly the SQL</h3>
                <pre className="overflow-x-auto rounded-md bg-zinc-950 p-3 text-xs leading-relaxed text-zinc-100">
                    <code>{lesson.sql}</code>
                </pre>
            </div>
            <div>
                <h3 className="text-xs font-semibold text-muted-foreground">Why it’s written this way</h3>
                <p>{renderInlineCode(lesson.why)}</p>
            </div>
            <div>
                <h3 className="text-xs font-semibold text-muted-foreground">Try it yourself</h3>
                <p>{renderInlineCode(lesson.tryIt)}</p>
            </div>
        </section>
    );
}

export function TopicSummary({ topic }: { topic: Topic }) {
    return (
        <div className="grid gap-4">
            <p className="text-sm leading-relaxed">{renderInlineCode(topic.summary)}</p>
            <div className="grid gap-3 sm:grid-cols-2">
                <FeatureList title="Laravel for Rust" items={topic.laravel} tone="orange" />
                <FeatureList title="Inertia" items={topic.inertia} tone="violet" />
            </div>
            {hubLessons[topic.id]?.length ? (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-muted-foreground">Rust you need here:</span>
                    {hubLessons[topic.id].map((id) => (
                        <Link
                            key={id}
                            href={lessonUrl(id)}
                            className="rounded-md border px-2 py-0.5 hover:border-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950/40"
                        >
                            {outline[id]}
                        </Link>
                    ))}
                </div>
            ) : null}
            {topic.docs.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                    <BookOpen className="size-3.5 text-muted-foreground" />
                    {topic.docs.map((doc) => (
                        <a
                            key={doc.href}
                            href={doc.href}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 hover:bg-accent"
                        >
                            {doc.label}
                            <ExternalLink className="size-3" />
                        </a>
                    ))}
                </div>
            )}
        </div>
    );
}

function FeatureList({ title, items, tone }: { title: string; items: string[]; tone: 'orange' | 'violet' }) {
    if (items.length === 0) return null;
    const chip =
        tone === 'orange'
            ? 'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950 dark:text-orange-300 dark:border-orange-900'
            : 'bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-950 dark:text-violet-300 dark:border-violet-900';

    return (
        <div className="grid gap-1.5">
            <p className="text-xs font-semibold text-muted-foreground">{title}</p>
            <div className="flex flex-wrap gap-1">
                {items.map((item) => (
                    <span key={item} className={`rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${chip}`}>
                        {item}
                    </span>
                ))}
            </div>
        </div>
    );
}

export function renderInlineCode(text: string) {
    return text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g).map((part, index) => {
        if (part.startsWith('`')) {
            return (
                <code key={index} className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]">
                    {part.slice(1, -1)}
                </code>
            );
        }
        if (part.startsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>;
        if (part.startsWith('*')) return <em key={index}>{part.slice(1, -1)}</em>;
        return part;
    });
}

export function CodeBlock({ codeRef }: { codeRef: CodeRef }) {
    const [snippet, setSnippet] = useState<Snippet | null | 'missing'>(null);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        let cancelled = false;
        void loadSource(codeRef.path).then((source) => {
            if (cancelled) return;
            setSnippet((source && extractSnippet(source, codeRef)) || 'missing');
        });
        return () => {
            cancelled = true;
        };
    }, [codeRef]);

    const location = snippet && snippet !== 'missing' ? `${codeRef.path}:${snippet.start}` : codeRef.path;
    const editorUrl = `vscode://file/${__PROJECT_ROOT__}/${location}`;

    const copy = () => {
        void navigator.clipboard?.writeText(location).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        });
    };

    return (
        <figure className="grid gap-2">
            {codeRef.note && <figcaption className="text-xs text-muted-foreground">{codeRef.note}</figcaption>}
            <div className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-100">
                <div className="flex items-center justify-between gap-2 border-b border-zinc-800 px-3 py-1.5 text-xs">
                    <span className="inline-flex min-w-0 items-center gap-1.5 font-mono text-zinc-300">
                        <FileCode2 className="size-3.5 shrink-0 text-zinc-500" />
                        <span className="truncate">
                            {codeRef.path}
                            {snippet && snippet !== 'missing' && (
                                <span className="text-zinc-500">
                                    :{snippet.start}–{snippet.end}
                                </span>
                            )}
                        </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1">
                        <button
                            type="button"
                            onClick={copy}
                            className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                            title="Copy file:line"
                        >
                            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                        </button>
                        <a
                            href={editorUrl}
                            className="rounded px-1.5 py-0.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                            title="Open in VS Code"
                        >
                            Open
                        </a>
                    </span>
                </div>
                {snippet === null && <div className="h-24 animate-pulse bg-zinc-900" />}
                {snippet === 'missing' && (
                    <p className="px-3 py-4 text-xs text-zinc-400">Couldn't find “{codeRef.anchor}” in this file.</p>
                )}
                {snippet && snippet !== 'missing' && (
                    <pre className="max-h-[28rem] overflow-auto py-2 text-[12px] leading-5">
                        <code className="grid">
                            {snippet.code.split('\n').map((line, index) => (
                                <span key={index} className="flex">
                                    <span className="w-12 shrink-0 pr-3 text-right text-zinc-600 select-none">
                                        {snippet.start + index}
                                    </span>
                                    <span className="pr-4 whitespace-pre">
                                        {highlight(line, languageOf(codeRef.path))}
                                    </span>
                                </span>
                            ))}
                            {snippet.truncated && <span className="pl-12 text-zinc-500">…</span>}
                        </code>
                    </pre>
                )}
            </div>
            {snippet && snippet !== 'missing' && languageOf(codeRef.path) === 'rust' && (
                <SyntaxChips code={snippet.code} />
            )}
        </figure>
    );
}
