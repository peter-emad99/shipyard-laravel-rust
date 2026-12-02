import { router } from '@inertiajs/react';
import { Plus, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { Avatar } from '@/components/Avatar';
import { OptionSelect } from '@/components/OptionSelect';
import { PageHeader } from '@/components/PageHeader';
import { cacheTag, PageLink } from '@/components/PageLink';
import { Pagination } from '@/components/Pagination';
import { DueDate, PriorityLabel } from '@/components/TaskBadges';
import { NewTaskInProjectDialog } from '@/components/tasks/NewTaskInProjectDialog';
import { TaskLink } from '@/components/tasks/TaskLink';
import { priorityOptions, statusOptions } from '@/components/tasks/options';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Explain } from '@/learn/Explain';
import { colorDot } from '@/lib/format';
import type { Paginator, Priority, RecentProject, Task, TaskStatus } from '@/types';
import { cn } from 'cn';

interface Filters {
    q: string;
    status: TaskStatus | null;
    priority: Priority | null;
    scope: 'assigned' | 'created' | 'all';
}

export default function Index({
    tasks,
    filters,
    projects,
}: {
    tasks: Paginator<Task>;
    filters: Filters;
    projects: RecentProject[];
}) {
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

    const setStatus = (task: Task, status: TaskStatus) =>
        router.patch(
            `/tasks/${task.id}`,
            { status },
            {
                only: ['tasks'],
                invalidateCacheTags: cacheTag.work,
                preserveScroll: true,
                optimistic: (props) => {
                    const page = props.tasks as Paginator<Task>;
                    const completed_at = status === 'done' ? new Date().toISOString() : null;
                    return {
                        tasks: {
                            ...page,
                            data: page.data.map((row) => (row.id === task.id ? { ...row, status, completed_at } : row)),
                        },
                    };
                },
                onError: (errors) => toast.error(Object.values(errors)[0]),
                onHttpException: () => {
                    toast.error('You can’t change this task.');
                    return false;
                },
            },
        );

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
                actions={
                    projects.length > 0 && (
                        <NewTaskInProjectDialog projects={projects}>
                            <Button>
                                <Plus /> New task
                            </Button>
                        </NewTaskInProjectDialog>
                    )
                }
            />

            <Explain id="tasks.index" className="grid gap-4">
                <div className="flex flex-wrap items-center gap-2">
                    <Tabs value={filters.scope} onValueChange={(scope) => visit({ scope: scope as Filters['scope'] })}>
                        <TabsList>
                            <TabsTrigger value="assigned">Assigned to me</TabsTrigger>
                            <TabsTrigger value="created">Created by me</TabsTrigger>
                            <TabsTrigger value="all">All</TabsTrigger>
                        </TabsList>
                    </Tabs>
                    <div className="relative min-w-56 flex-1">
                        <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
                        <Input
                            value={q}
                            onChange={(event) => setQ(event.target.value)}
                            placeholder="Search titles and descriptions…"
                            aria-label="Search tasks"
                            className="bg-card pl-9"
                        />
                    </div>
                    <OptionSelect
                        options={[{ value: '', label: 'Any status' }, ...statusOptions]}
                        value={filters.status ?? ''}
                        onValueChange={(status) => visit({ status: (status || null) as TaskStatus | null })}
                        aria-label="Status"
                        className="w-40 bg-card"
                    />
                    <OptionSelect
                        options={[{ value: '', label: 'Any priority' }, ...priorityOptions]}
                        value={filters.priority ?? ''}
                        onValueChange={(priority) => visit({ priority: (priority || null) as Priority | null })}
                        aria-label="Priority"
                        className="w-40 bg-card"
                    />
                </div>

                <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
                    <Table className="min-w-[760px] table-fixed">
                        <TableHeader>
                            <TableRow className="bg-muted/40 hover:bg-muted/40">
                                <TableHead className="w-11 pl-4" />
                                <TableHead>Task</TableHead>
                                <TableHead className="w-44">Project</TableHead>
                                <TableHead className="w-24">Priority</TableHead>
                                <TableHead className="w-40">Due</TableHead>
                                <TableHead className="w-40">Status</TableHead>
                                <TableHead className="w-14" />
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {tasks.data.length === 0 && (
                                <TableRow className="hover:bg-transparent">
                                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                                        No tasks match these filters.
                                    </TableCell>
                                </TableRow>
                            )}
                            {tasks.data.map((task) => {
                                const done = task.status === 'done';

                                return (
                                    <TableRow key={task.id} className="h-12">
                                        <TableCell className="pl-4">
                                            <Checkbox
                                                checked={done}
                                                aria-label={done ? `Reopen ${task.title}` : `Complete ${task.title}`}
                                                onCheckedChange={(checked) =>
                                                    setStatus(task, checked ? 'done' : 'todo')
                                                }
                                                className="rounded-full data-[state=checked]:border-emerald-500 data-[state=checked]:bg-emerald-500"
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <TaskLink
                                                task={task}
                                                project={task.project!}
                                                canEdit
                                                className={cn(
                                                    'block truncate font-medium hover:underline',
                                                    done && 'text-muted-foreground line-through',
                                                )}
                                            >
                                                {task.title}
                                            </TaskLink>
                                        </TableCell>
                                        <TableCell>
                                            {task.project && (
                                                <PageLink
                                                    href={`/projects/${task.project.slug}`}
                                                    className="flex items-center gap-1.5 text-muted-foreground hover:underline"
                                                >
                                                    <span
                                                        className={cn(
                                                            'size-2 shrink-0 rounded-full',
                                                            colorDot[task.project.color],
                                                        )}
                                                    />
                                                    <span className="truncate">{task.project.name}</span>
                                                </PageLink>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <PriorityLabel priority={task.priority} />
                                        </TableCell>
                                        <TableCell>
                                            <DueDate due={task.due_on} completed={task.completed_at} />
                                        </TableCell>
                                        <TableCell className="px-0">
                                            <OptionSelect
                                                variant="ghost"
                                                options={statusOptions}
                                                value={task.status}
                                                aria-label={`Status of ${task.title}`}
                                                onValueChange={(status) => setStatus(task, status as TaskStatus)}
                                            />
                                        </TableCell>
                                        <TableCell>{task.assignee && <Avatar user={task.assignee} />}</TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </div>

                <Pagination paginator={tasks} only={['tasks', 'filters']} />
            </Explain>
        </>
    );
}
