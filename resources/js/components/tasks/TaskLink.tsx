import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';

import type { Project, SharedProps, Task } from '@/types';

/**
 * An instant visit: the task page opens at once with what this row already knows, and the server's
 * props replace it when they arrive. It isn't prefetched, as a list would fetch a page per hovered row.
 */
export function TaskLink({
    task,
    project,
    canEdit,
    className,
    children,
}: {
    task: Task;
    project: Project;
    canEdit: boolean;
    className?: string;
    children: ReactNode;
}) {
    return (
        <Link
            href={`/tasks/${task.id}`}
            component="Tasks/Show"
            pageProps={(_current, shared) => ({
                ...shared,
                task: { ...task, project },
                me: (shared as SharedProps).auth.user,
                members: task.assignee ? [task.assignee] : [],
                can: { update: canEdit, delete: false, review: false },
                review_pending: false,
            })}
            className={className}
        >
            {children}
        </Link>
    );
}
