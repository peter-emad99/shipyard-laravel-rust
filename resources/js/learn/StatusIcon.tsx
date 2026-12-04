import { Circle, CircleCheck, CircleDot, RotateCcw } from 'lucide-react';

import { cn } from 'cn';

import { type Status, statuses } from './progress';

const icons = {
    new: { icon: Circle, className: 'text-muted-foreground/50' },
    learning: { icon: CircleDot, className: 'text-sky-600' },
    review: { icon: RotateCcw, className: 'text-amber-600' },
    mastered: { icon: CircleCheck, className: 'text-emerald-600' },
} satisfies Record<Status, unknown>;

export function StatusIcon({ status, className }: { status: Status; className?: string }) {
    const { icon: Icon, className: tone } = icons[status];
    const label = statuses.find(({ id }) => id === status)?.label;
    return <Icon className={cn('size-4 shrink-0', tone, className)} aria-label={label} />;
}
