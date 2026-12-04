import { ArrowRight, BookOpen, CircleCheck } from 'lucide-react';

import { PageHeader } from '@/components/PageHeader';
import { PageLink } from '@/components/PageLink';
import { Button } from '@/components/ui/button';
import { renderInlineCode } from '@/learn/CodeDrawer';
import { course, lessons } from '@/learn/course';
import { mindset } from '@/learn/language';
import { lessonUrl, parts } from '@/learn/outline';
import { useFinishedLessons } from '@/learn/useFinishedLessons';

export default function RustIndex() {
    const { finished } = useFinishedLessons();
    const next = lessons.find((lesson) => !finished.includes(lesson.id));

    return (
        <>
            <PageHeader
                title={course.title}
                description={<span className="block max-w-3xl">{course.intro}</span>}
                actions={
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" nativeButton={false} render={<PageLink href="/rust/reference" />}>
                            <BookOpen /> Reference
                        </Button>
                        {next && (
                            <Button nativeButton={false} render={<PageLink href={lessonUrl(next.id)} />}>
                                {finished.length > 0 ? 'Continue' : 'Start'}: {next.title} <ArrowRight />
                            </Button>
                        )}
                    </div>
                }
            />

            <section className="grid gap-3">
                <h2 className="text-lg font-semibold">Rust in one minute</h2>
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
            </section>

            {parts.map((part) => (
                <section key={part.title} className="grid gap-3">
                    <div>
                        <h2 className="text-lg font-semibold">{part.title}</h2>
                        <p className="text-sm text-muted-foreground">{part.summary}</p>
                    </div>
                    <ol className="grid gap-2">
                        {lessons
                            .filter((lesson) => part.lessons.includes(lesson.id))
                            .map((lesson) => (
                                <li key={lesson.id}>
                                    <PageLink
                                        href={lessonUrl(lesson.id)}
                                        className="flex items-center gap-4 rounded-xl border bg-card px-4 py-3 shadow-sm transition-colors hover:bg-accent"
                                    >
                                        <span className="w-6 text-center text-lg font-semibold text-muted-foreground tabular-nums">
                                            {lessons.indexOf(lesson) + 1}
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block font-medium">{lesson.title}</span>
                                            <span className="block text-sm text-muted-foreground">
                                                {lesson.question}
                                            </span>
                                        </span>
                                        {finished.includes(lesson.id) ? (
                                            <CircleCheck className="size-5 text-emerald-600" aria-label="Finished" />
                                        ) : (
                                            <ArrowRight className="size-5 text-muted-foreground" />
                                        )}
                                    </PageLink>
                                </li>
                            ))}
                    </ol>
                </section>
            ))}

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
                <p className="mt-3 text-sm">{course.short}</p>
            </section>
        </>
    );
}
