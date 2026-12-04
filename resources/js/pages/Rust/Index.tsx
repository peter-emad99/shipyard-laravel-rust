import { ArrowRight, BookOpen, RotateCcw, Route, Search, Star } from 'lucide-react';
import { useState } from 'react';

import { PageHeader } from '@/components/PageHeader';
import { PageLink } from '@/components/PageLink';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CopyButton } from '@/learn/Code';
import { renderInlineCode } from '@/learn/CodeDrawer';
import { course, lessons } from '@/learn/course';
import { DecoderPicker } from '@/learn/Decoder';
import { ExplainLine, SymbolCards } from '@/learn/ExplainLine';
import { mindset } from '@/learn/language';
import { lessonUrl, parts, readerTrack, weeks } from '@/learn/outline';
import { type Status, sessionNote, statuses, useProgress } from '@/learn/progress';
import { ReviewPractice } from '@/learn/ReviewPractice';
import { RustOnlyList } from '@/learn/RustOnlyList';
import { StatusIcon } from '@/learn/StatusIcon';
import { Symbols } from '@/learn/Symbols';
import { useUrlTab } from '@/learn/useUrlTab';

const tabs = ['lessons', 'read', 'review'] as const;

export default function RustIndex() {
    const [tab, setTab] = useUrlTab(tabs, 'lessons');
    const { progress, status } = useProgress();

    const mastered = lessons.filter((lesson) => status(lesson.id) === 'mastered').length;
    const due = lessons.filter((lesson) => status(lesson.id) === 'review');
    const last = progress.last && lessons.find((lesson) => lesson.id === progress.last?.id);
    const next = lessons.find((lesson) => status(lesson.id) === 'new');

    return (
        <>
            <PageHeader
                title={course.title}
                description={<span className="block max-w-3xl">{course.intro}</span>}
                actions={
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" nativeButton={false} render={<PageLink href="/rust/tours" />}>
                            <Route /> Code tours
                        </Button>
                        <Button variant="outline" nativeButton={false} render={<PageLink href="/rust/reference" />}>
                            <BookOpen /> Reference
                        </Button>
                        {!last && next && (
                            <Button nativeButton={false} render={<PageLink href={lessonUrl(next.id)} />}>
                                Start: {next.title} <ArrowRight />
                            </Button>
                        )}
                    </div>
                }
            />

            <section className="grid gap-3 md:grid-cols-[1fr_auto] md:items-center">
                <Progress value={(mastered / lessons.length) * 100} aria-label="Lessons mastered">
                    <span className="text-sm">
                        <span className="font-medium tabular-nums">
                            {mastered} of {lessons.length}
                        </span>{' '}
                        lessons mastered
                    </span>
                </Progress>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    Copy as session note
                    <CopyButton
                        text={sessionNote(progress)}
                        className="rounded-md border p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                    />
                </div>
            </section>

            {(last || due.length > 0) && (
                <div className="grid gap-3 md:grid-cols-2">
                    {last && (
                        <PageLink
                            href={`${lessonUrl(last.id)}${progress.last?.tab && progress.last.tab !== 'understand' ? `?tab=${progress.last.tab}` : ''}`}
                            className="grid gap-1 rounded-xl border border-violet-200 bg-violet-50 p-4 hover:bg-violet-100 dark:border-violet-900 dark:bg-violet-950/40 dark:hover:bg-violet-950/70"
                        >
                            <span className="text-xs font-medium text-violet-700 dark:text-violet-300">
                                Continue where you left off
                            </span>
                            <span className="flex items-center gap-2 font-medium">
                                {lessons.indexOf(last) + 1}. {last.title} <ArrowRight className="size-4" />
                            </span>
                        </PageLink>
                    )}
                    {due.length > 0 && (
                        <button
                            type="button"
                            onClick={() => setTab('review')}
                            className="grid gap-1 rounded-xl border border-amber-200 bg-amber-50 p-4 text-left hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/40 dark:hover:bg-amber-950/70"
                        >
                            <span className="flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                                <RotateCcw className="size-3.5" /> Review due
                            </span>
                            <span className="font-medium">{due.map((lesson) => lesson.title).join(', ')}</span>
                        </button>
                    )}
                </div>
            )}

            <Tabs
                value={tab}
                onValueChange={(value: string) => setTab(value as (typeof tabs)[number])}
                className="gap-6"
            >
                <TabsList className="w-full max-w-lg">
                    <TabsTrigger value="lessons">Lessons</TabsTrigger>
                    <TabsTrigger value="read">Read any line</TabsTrigger>
                    <TabsTrigger value="review">Review practice</TabsTrigger>
                </TabsList>
                <TabsContent value="lessons" className="grid grid-cols-1 gap-6">
                    <LessonList status={status} />
                    <WeeklyPlan />
                    <Mindset />
                </TabsContent>
                <TabsContent value="read" className="grid grid-cols-1 gap-6">
                    <section className="grid gap-3">
                        <h2 className="text-lg font-semibold">Real code: click any underlined piece</h2>
                        <DecoderPicker />
                    </section>
                    <section className="grid gap-3">
                        <h2 className="text-lg font-semibold">Symbols, read aloud</h2>
                        <Symbols />
                    </section>
                    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
                        <section className="grid gap-3">
                            <h2 className="text-lg font-semibold">Explain a line from anywhere</h2>
                            <ExplainLine />
                        </section>
                        <section className="grid gap-3">
                            <h2 className="text-lg font-semibold">Symbol flash cards</h2>
                            <SymbolCards />
                        </section>
                    </div>
                    <section className="grid gap-3">
                        <h2 className="text-lg font-semibold">Only in Rust</h2>
                        <RustOnlyList />
                    </section>
                </TabsContent>
                <TabsContent value="review" className="grid grid-cols-1 gap-3">
                    <p className="max-w-3xl text-sm text-muted-foreground">
                        Answer from memory before you open anything. A lesson comes back here when you marked it
                        mastered with confidence 3 or less, or haven’t opened it for a week.
                    </p>
                    <ReviewPractice />
                </TabsContent>
            </Tabs>
        </>
    );
}

type Filter = 'all' | 'reader' | Status;

function LessonList({ status }: { status: (id: string) => Status }) {
    const [query, setQuery] = useState('');
    const [filter, setFilter] = useState<Filter>('all');
    const text = query.trim().toLowerCase();

    const visible = (id: string, title: string, question: string) =>
        (filter === 'all' || (filter === 'reader' ? readerTrack.includes(id) : status(id) === filter)) &&
        (!text || `${title} ${question}`.toLowerCase().includes(text));

    const filters: { id: Filter; label: string }[] = [
        { id: 'all', label: 'All' },
        { id: 'reader', label: '★ Reader track' },
        ...statuses,
    ];

    return (
        <div className="grid gap-6">
            <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search lessons"
                        aria-label="Search lessons"
                        className="pl-8"
                    />
                </div>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter lessons">
                    {filters.map(({ id, label }) => (
                        <Button
                            key={id}
                            size="sm"
                            variant={filter === id ? 'default' : 'outline'}
                            aria-pressed={filter === id}
                            onClick={() => setFilter(id)}
                        >
                            {label}
                        </Button>
                    ))}
                </div>
            </div>
            {filter === 'reader' && (
                <p className="max-w-3xl text-sm text-muted-foreground">
                    Short on time? These lessons are enough to read this app’s code. Come back for the rest when you
                    start writing it.
                </p>
            )}

            {parts.map((part) => {
                const shown = lessons.filter(
                    (lesson) => part.lessons.includes(lesson.id) && visible(lesson.id, lesson.title, lesson.question),
                );
                if (shown.length === 0) return null;
                return (
                    <section key={part.title} className="grid gap-3">
                        <div>
                            <h2 className="text-lg font-semibold">{part.title}</h2>
                            <p className="text-sm text-muted-foreground">{part.summary}</p>
                        </div>
                        <ol className="grid gap-2">
                            {shown.map((lesson) => (
                                <li key={lesson.id}>
                                    <PageLink
                                        href={lessonUrl(lesson.id)}
                                        className="flex items-center gap-4 rounded-xl border bg-card px-4 py-3 shadow-sm transition-colors hover:bg-accent"
                                    >
                                        <span className="w-6 text-center text-lg font-semibold text-muted-foreground tabular-nums">
                                            {lessons.indexOf(lesson) + 1}
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="flex items-center gap-1.5 font-medium">
                                                {lesson.title}
                                                {readerTrack.includes(lesson.id) && (
                                                    <Star
                                                        className="size-3.5 fill-amber-400 text-amber-500"
                                                        aria-label="Reader track"
                                                    />
                                                )}
                                            </span>
                                            <span className="block text-sm text-muted-foreground">
                                                {lesson.question}
                                            </span>
                                        </span>
                                        <StatusIcon status={status(lesson.id)} className="size-5" />
                                    </PageLink>
                                </li>
                            ))}
                        </ol>
                    </section>
                );
            })}

            <section className="rounded-xl border bg-card p-4 shadow-sm">
                <h2 className="font-medium">Four stages in each lesson</h2>
                <ol className="mt-2 grid list-decimal gap-1 pl-5 text-sm text-muted-foreground">
                    {course.steps.map((step) => (
                        <li key={step.name}>
                            <span className="font-medium text-foreground">{step.name}: </span>
                            {renderInlineCode(step.text)}
                        </li>
                    ))}
                </ol>
                <p className="mt-3 text-sm">Exercises are optional. The goal is reading and understanding.</p>
            </section>
        </div>
    );
}

function Mindset() {
    return (
        <section className="grid gap-3">
            <h2 className="text-lg font-semibold">Rust in one minute</h2>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {mindset.map((item) => (
                    <div key={item.title} className="grid content-start gap-1 rounded-xl border bg-card p-4 shadow-sm">
                        <h3 className="font-medium">{renderInlineCode(item.title)}</h3>
                        <p className="text-sm text-muted-foreground">{renderInlineCode(item.text)}</p>
                    </div>
                ))}
            </div>
        </section>
    );
}

function WeeklyPlan() {
    return (
        <section className="grid gap-3">
            <h2 className="text-lg font-semibold">A three-week plan</h2>
            <p className="max-w-3xl text-sm text-muted-foreground">About 30 minutes a day, reader track first.</p>
            <div className="grid gap-3 md:grid-cols-3">
                {weeks.map((week) => (
                    <div key={week.title} className="grid content-start gap-2 rounded-xl border bg-card p-4 shadow-sm">
                        <h3 className="font-medium">{week.title}</h3>
                        <ol className="grid list-decimal gap-1 pl-5 text-sm text-muted-foreground">
                            {week.days.map((day) => (
                                <li key={day}>{renderInlineCode(day)}</li>
                            ))}
                        </ol>
                    </div>
                ))}
            </div>
        </section>
    );
}
