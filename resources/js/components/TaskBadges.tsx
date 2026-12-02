import { CalendarClock } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { cn } from 'cn';
import { formatDate, isOverdue, priorityClasses, priorityLabel, statusClasses, statusLabel } from '@/lib/format';
import type { Priority, TaskStatus } from '@/types';

export function StatusBadge({ status, className }: { status: TaskStatus; className?: string }) {
    return (
        <Badge variant="secondary" className={cn(statusClasses[status], className)}>
            {statusLabel(status)}
        </Badge>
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
