import type { Option } from '@/components/OptionSelect';
import { Avatar } from '@/components/Avatar';
import { priorities, statuses } from '@/lib/format';
import type { Priority, TaskStatus, UserSummary } from '@/types';
import { cn } from 'cn';

export const statusDot: Record<TaskStatus, string> = {
    todo: 'bg-zinc-400',
    in_progress: 'bg-blue-500',
    review: 'bg-amber-500',
    done: 'bg-emerald-500',
};

const priorityDot: Record<Priority, string> = {
    low: 'bg-zinc-400',
    medium: 'bg-sky-500',
    high: 'bg-orange-500',
    urgent: 'bg-red-500',
};

const dot = (color: string) => <span className={cn('size-2 shrink-0 rounded-full', color)} />;

export const statusOptions: Option[] = statuses.map((status) => ({ ...status, icon: dot(statusDot[status.value]) }));

export const priorityOptions: Option[] = priorities.map((priority) => ({
    ...priority,
    icon: dot(priorityDot[priority.value]),
}));

export const memberOptions = (members: (UserSummary & { open_tasks?: number })[]): Option[] => [
    { value: '', label: 'Unassigned' },
    ...members.map((member) => ({
        value: String(member.id),
        label: member.open_tasks === undefined ? member.name : `${member.name} · ${member.open_tasks} open`,
        icon: <Avatar user={member} className="size-5" />,
    })),
];
