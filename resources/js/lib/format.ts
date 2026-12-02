import type { Priority, ProjectColor, TaskStatus } from '@/types';

export const statuses: { value: TaskStatus; label: string }[] = [
    { value: 'todo', label: 'To do' },
    { value: 'in_progress', label: 'In progress' },
    { value: 'review', label: 'In review' },
    { value: 'done', label: 'Done' },
];

export const priorities: { value: Priority; label: string }[] = [
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
    { value: 'urgent', label: 'Urgent' },
];

export const statusLabel = (status: TaskStatus) => statuses.find((s) => s.value === status)?.label ?? status;
export const priorityLabel = (priority: Priority) => priorities.find((p) => p.value === priority)?.label ?? priority;

export const statusClasses: Record<TaskStatus, string> = {
    todo: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
    in_progress: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
    review: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
    done: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
};

export const priorityClasses: Record<Priority, string> = {
    low: 'text-zinc-500',
    medium: 'text-sky-600 dark:text-sky-400',
    high: 'text-orange-600 dark:text-orange-400',
    urgent: 'text-red-600 dark:text-red-400 font-semibold',
};

export const colorHex: Record<ProjectColor, string> = {
    indigo: '#6366f1',
    emerald: '#10b981',
    amber: '#f59e0b',
    rose: '#f43f5e',
    sky: '#0ea5e9',
    violet: '#8b5cf6',
};

export const colorDot: Record<ProjectColor, string> = {
    indigo: 'bg-indigo-500',
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-500',
    rose: 'bg-rose-500',
    sky: 'bg-sky-500',
    violet: 'bg-violet-500',
};

export const projectColors = Object.keys(colorDot) as ProjectColor[];

export const colorBar: Record<ProjectColor, string> = {
    indigo: 'from-indigo-500 to-indigo-400',
    emerald: 'from-emerald-500 to-emerald-400',
    amber: 'from-amber-500 to-amber-400',
    rose: 'from-rose-500 to-rose-400',
    sky: 'from-sky-500 to-sky-400',
    violet: 'from-violet-500 to-violet-400',
};

/** For calendar dates (`2026-12-02`). A fixed locale keeps the SSR output and the hydrated output identical; use `<LocalTime>` for timestamps. */
export function formatDate(value: string | null): string {
    if (!value) return '—';
    return new Date(`${value.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
    });
}

export function isOverdue(due: string | null, completed: string | null): boolean {
    if (!due || completed) return false;
    return due < new Date().toISOString().slice(0, 10);
}

export function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function initials(name: string): string {
    return name
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');
}

export function decodeLabel(label: string): string {
    return label.replace('&laquo;', '«').replace('&raquo;', '»');
}
