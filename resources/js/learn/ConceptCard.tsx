import { Code2, Lightbulb } from 'lucide-react';
import { useState } from 'react';

import { PageLink } from '@/components/PageLink';
import { Button } from '@/components/ui/button';

import { Code } from './Code';
import { CodeBlock, renderInlineCode } from './CodeDrawer';
import { lessonFor } from './course';
import type { Concept } from './language';
import { lessonUrl } from './outline';

/** `lesson` is the page it's already on, if any. */
export function ConceptCard({ concept, lesson: current }: { concept: Concept; lesson?: string }) {
    const [open, setOpen] = useState(false);
    const lesson = lessonFor(concept.id);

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
            <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" aria-expanded={open} onClick={() => setOpen(!open)}>
                    <Code2 /> {open ? 'Hide the app’s code' : 'See it in this app'}
                </Button>
                {lesson && lesson.id !== current && (
                    <Button
                        variant="ghost"
                        size="sm"
                        nativeButton={false}
                        render={<PageLink href={lessonUrl(lesson.id)} />}
                    >
                        <Lightbulb /> Go deeper: {lesson.title}
                    </Button>
                )}
            </div>
            {open && <CodeBlock codeRef={concept.ref} />}
        </article>
    );
}
