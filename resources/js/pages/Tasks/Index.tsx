import { Link, router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Avatar } from '@/components/Avatar';
import { Select } from '@/components/Field';
import { PageHeader } from '@/components/PageHeader';
import { Pagination } from '@/components/Pagination';
import { DueDate, PriorityLabel, StatusBadge } from '@/components/TaskBadges';
import { Input } from '@/components/ui/input';
import { Explain } from '@/learn/Explain';
import { colorDot, priorities, statuses } from '@/lib/format';
import type { Paginator, Priority, Task, TaskStatus } from '@/types';
import { cn } from 'cn';

interface Filters {
    q: string;
    status: TaskStatus | null;
    priority: Priority | null;
    scope: 'assigned' | 'created' | 'all';
}

export default function Index({ tasks, filters }: { tasks: Paginator<Task>; filters: Filters }) {
    const [q, setQ] = useState(filters.q);
    const first = useRef(true);

    const visit = (changes: Partial<Filters>) => {
        const next = { ...filters, q, ...changes };
        router.get(
            '/tasks',
            {
                q: next.q || undefined,
                status: next.status ?? undefined,
                priority: next.priority ?? undefined,
                scope: next.scope === 'assigned' ? undefined : next.scope,
            },
            { preserveState: true, preserveScroll: true, replace: true, only: ['tasks', 'filters'] },
        );
    };

    useEffect(() => {
        if (first.current) {
            first.current = false;
            return;
        }
        const timer = setTimeout(() => visit({ q }), 300);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [q]);

    return (
        <>
            <PageHeader
                title="Tasks"
                description={
                    filters.q
                        ? `Search results for “${filters.q}” (full-text search engine)`
                        : 'Filter, search, and page through tasks.'
                }
            />

            <Explain id="tasks.index" className="grid gap-4">
                <div className="flex flex-wrap items-center gap-2">
                    <div className="flex rounded-lg border bg-card p-0.5 text-sm">
                        {(['assigned', 'created', 'all'] as const).map((scope) => (
                            <button
                                key={scope}
                                type="button"
                                onClick={() => visit({ scope })}
                                className={cn(
                                    'rounded-md px-3 py-1 capitalize',
                                    filters.scope === scope && 'bg-primary text-primary-foreground',
                                )}
                            >
                                {scope === 'assigned'
                                    ? 'Assigned to me'
                                    : scope === 'created'
                                      ? 'Created by me'
                                      : 'All'}
                            </button>
                        ))}
                    </div>
                    <label className="relative min-w-56 flex-1">
                        <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
                        <Input
                            value={q}
                            onChange={(event) => setQ(event.target.value)}
                            placeholder="Search titles and descriptions…"
                            className="bg-card pl-9"
                        />
                    </label>
                    <Select
                        value={filters.status ?? ''}
                        onChange={(event) => visit({ status: (event.target.value || null) as TaskStatus | null })}
                        className="w-36 bg-card"
                    >
                        <option value="">Any status</option>
                        {statuses.map((s) => (
                            <option key={s.value} value={s.value}>
                                {s.label}
                            </option>
                        ))}
                    </Select>
                    <Select
                        value={filters.priority ?? ''}
                        onChange={(event) => visit({ priority: (event.target.value || null) as Priority | null })}
                        className="w-36 bg-card"
                    >
                        <option value="">Any priority</option>
                        {priorities.map((p) => (
                            <option key={p.value} value={p.value}>
                                {p.label}
                            </option>
                        ))}
                    </Select>
                </div>

                <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
                    <table className="w-full text-sm">
                        <thead className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                            <tr>
                                <th className="px-4 py-2 font-medium">Task</th>
                                <th className="hidden px-4 py-2 font-medium md:table-cell">Project</th>
                                <th className="px-4 py-2 font-medium">Priority</th>
                                <th className="hidden px-4 py-2 font-medium sm:table-cell">Due</th>
                                <th className="px-4 py-2 font-medium">Status</th>
                                <th className="px-4 py-2" />
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {tasks.data.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                                        No tasks match these filters.
                                    </td>
                                </tr>
                            )}
                            {tasks.data.map((task) => (
                                <tr key={task.id} className="hover:bg-accent/40">
                                    <td className="max-w-xs px-4 py-2.5">
                                        <Link
                                            href={`/tasks/${task.id}`}
                                            prefetch
                                            className="block truncate font-medium hover:underline"
                                        >
                                            {task.title}
                                        </Link>
                                    </td>
                                    <td className="hidden px-4 py-2.5 md:table-cell">
                                        {task.project && (
                                            <Link
                                                href={`/projects/${task.project.slug}`}
                                                className="inline-flex items-center gap-1.5 text-muted-foreground hover:underline"
                                            >
                                                <span
                                                    className={cn('size-2 rounded-full', colorDot[task.project.color])}
                                                />
                                                {task.project.name}
                                            </Link>
                                        )}
                                    </td>
                                    <td className="px-4 py-2.5">
                                        <PriorityLabel priority={task.priority} />
                                    </td>
                                    <td className="hidden px-4 py-2.5 sm:table-cell">
                                        <DueDate due={task.due_on} completed={task.completed_at} />
                                    </td>
                                    <td className="px-4 py-2.5">
                                        <StatusBadge status={task.status} />
                                    </td>
                                    <td className="px-4 py-2.5">{task.assignee && <Avatar user={task.assignee} />}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <Pagination paginator={tasks} only={['tasks', 'filters']} />
            </Explain>
        </>
    );
}
