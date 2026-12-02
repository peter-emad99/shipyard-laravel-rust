import { GraduationCap } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from 'cn';

import { useLearning } from './LearningContext';
import { topicById } from './registry';

/**
 * Wraps a piece of UI with its "how it's built" annotation. When Learning mode is on, the section
 * gets a dashed outline and a badge; clicking the badge opens the code drawer for that topic.
 */
export function Explain({
    id,
    children,
    className,
    inline = false,
}: {
    id: string;
    children: ReactNode;
    className?: string;
    inline?: boolean;
}) {
    const { enabled, open } = useLearning();
    const topic = topicById.get(id);

    if (!enabled || !topic) {
        return inline ? <>{children}</> : <div className={className}>{children}</div>;
    }

    const Tag = inline ? 'span' : 'div';

    return (
        <Tag
            className={cn(
                'relative rounded-xl outline-2 outline-offset-4 outline-dashed outline-violet-400/50 transition hover:outline-violet-500',
                inline && 'inline-block',
                className,
            )}
        >
            <LearnBadge id={id} onClick={() => open(id)} label={topic.title} />
            {children}
        </Tag>
    );
}

export function LearnBadge({ id, onClick, label }: { id: string; onClick: () => void; label: string }) {
    const topic = topicById.get(id)!;

    return (
        <button
            type="button"
            onClick={onClick}
            title={label}
            className="absolute -top-3 right-2 z-20 inline-flex max-w-[calc(100%-1rem)] items-center gap-1 rounded-full border border-violet-300 bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700 shadow-sm transition hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950 dark:text-violet-300"
        >
            <GraduationCap className="size-3 shrink-0" />
            <span className="truncate">
                {topic.laravel.length > 0 && <span className="text-orange-600 dark:text-orange-400">Laravel</span>}
                {topic.laravel.length > 0 && topic.inertia.length > 0 && ' + '}
                {topic.inertia.length > 0 && <span className="text-violet-700 dark:text-violet-300">Inertia</span>}
                <span className="font-normal text-violet-500"> · {topic.title}</span>
            </span>
        </button>
    );
}
