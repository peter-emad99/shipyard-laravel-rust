import { CalendarClock } from 'lucide-react';

import { cn } from 'cn';
import { formatDate, isOverdue, priorityClasses, priorityLabel, statusClasses, statusLabel } from '@/lib/format';
import type { Priority, TaskStatus } from '@/types';

export function StatusBadge({ status, className }: { status: TaskStatus; className?: string }) {
    return (
        <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', statusClasses[status], className)}>
            {statusLabel(status)}
        </span>
    );
}

export function PriorityLabel({ priority }: { priority: Priority }) {
    return <span className={cn('text-xs', priorityClasses[priority])}>{priorityLabel(priority)}</span>;
}

export function DueDate({ due, completed }: { due: string | null; completed: string | null }) {
    if (!due) return null;
    const overdue = isOverdue(due, completed);

    return (
        <span className={cn('inline-flex items-center gap-1 text-xs text-muted-foreground', overdue && 'text-red-600')}>
            <CalendarClock className="size-3" />
            {overdue ? 'Overdue · ' : ''}
            {formatDate(due)}
        </span>
    );
}
