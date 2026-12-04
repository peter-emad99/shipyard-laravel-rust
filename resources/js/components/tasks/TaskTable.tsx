import { usePage } from '@inertiajs/react';
import { ArrowDown, ArrowUp, ChevronsUpDown, MessageSquare, Plus } from 'lucide-react';
import { type KeyboardEvent, useMemo, useRef, useState } from 'react';

import { DatePicker } from '@/components/DatePicker';
import { OptionSelect } from '@/components/OptionSelect';
import { DueDate, PriorityLabel, StatusBadge } from '@/components/TaskBadges';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { emptyTask, type NewTask, type TaskActions } from '@/hooks/useTaskActions';
import { isOverdue, priorities, statuses } from '@/lib/format';
import type { Priority, Project, Task, TaskStatus, UserSummary } from '@/types';
import { cn } from 'cn';

import { memberOptions, priorityOptions, statusOptions } from './options';
import { TaskLink } from './TaskLink';
import { TaskMenu } from './TaskMenu';

type SortKey = 'title' | 'status' | 'priority' | 'due_on' | 'assignee';
interface Sort {
    key: SortKey;
    descending: boolean;
}

const rank = <T extends string>(list: { value: T }[], value: T) => list.findIndex((item) => item.value === value);

const compare: Record<SortKey, (a: Task, b: Task) => number> = {
    title: (a, b) => a.title.localeCompare(b.title),
    status: (a, b) => rank(statuses, a.status) - rank(statuses, b.status),
    priority: (a, b) => rank(priorities, a.priority) - rank(priorities, b.priority),
    due_on: (a, b) => (a.due_on ?? '9999').localeCompare(b.due_on ?? '9999'),
    assignee: (a, b) => (a.assignee?.name ?? '~').localeCompare(b.assignee?.name ?? '~'),
};

export function TaskTable({
    tasks,
    project,
    members,
    canEdit,
    canManage,
    filtered,
    newStatus,
    highlight,
    actions,
}: {
    tasks: Task[];
    project: Project;
    members: UserSummary[];
    canEdit: boolean;
    canManage: boolean;
    /** Whether a search or status filter hides some tasks. */
    filtered: boolean;
    /** The status a task added inline starts with, so it stays visible under a status filter. */
    newStatus: TaskStatus;
    /** A task a teammate just changed. */
    highlight?: number | null;
    actions: TaskActions;
}) {
    const me = usePage().props.auth.user;
    const [sort, setSort] = useState<Sort | null>(null);
    const people = useMemo(() => memberOptions(members), [members]);

    const rows = useMemo(() => {
        if (!sort) return tasks;
        const sorted = [...tasks].sort(compare[sort.key]);
        return sort.descending ? sorted.reverse() : sorted;
    }, [tasks, sort]);

    const toggleSort = (key: SortKey) =>
        setSort((current) =>
            current?.key !== key ? { key, descending: false } : current.descending ? null : { key, descending: true },
        );

    const header = (key: SortKey, label: string, className?: string) => {
        const active = sort?.key === key;
        const Icon = !active ? ChevronsUpDown : sort.descending ? ArrowDown : ArrowUp;

        return (
            <TableHead
                className={className}
                aria-sort={!active ? 'none' : sort.descending ? 'descending' : 'ascending'}
            >
                <Button
                    variant="ghost"
                    size="sm"
                    className="-ml-2 px-2 text-xs text-muted-foreground"
                    onClick={() => toggleSort(key)}
                >
                    {label} <Icon className={cn('size-3', !active && 'opacity-40')} />
                </Button>
            </TableHead>
        );
    };

    return (
        <Table className="min-w-[860px] table-fixed">
            <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead className="w-11 pl-4" />
                    {header('title', 'Task')}
                    {header('status', 'Status', 'w-40')}
                    {header('priority', 'Priority', 'w-32')}
                    {header('due_on', 'Due', 'w-32')}
                    {header('assignee', 'Assignee', 'w-44')}
                    <TableHead className="w-12" />
                </TableRow>
            </TableHeader>
            <TableBody>
                {canEdit && (
                    <InlineNewTask
                        people={people}
                        status={newStatus}
                        onAdd={(task, onError) => actions.add(task, project.id, onError)}
                    />
                )}
                {rows.map((task) => (
                    <Row
                        key={task.id}
                        task={task}
                        project={project}
                        people={people}
                        // `TaskPolicy::update`: viewers may change tasks assigned to them.
                        canEdit={(canEdit || task.assignee_id === me?.id) && !task.pending}
                        canDelete={canManage || task.creator_id === me?.id}
                        highlighted={task.id === highlight}
                        actions={actions}
                    />
                ))}
                {rows.length === 0 && (
                    <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                            {filtered ? 'No tasks match these filters.' : 'No tasks yet.'}
                        </TableCell>
                    </TableRow>
                )}
            </TableBody>
        </Table>
    );
}

function Row({
    task,
    project,
    people,
    canEdit,
    canDelete,
    highlighted,
    actions,
}: {
    task: Task;
    project: Project;
    people: ReturnType<typeof memberOptions>;
    canEdit: boolean;
    canDelete: boolean;
    highlighted: boolean;
    actions: TaskActions;
}) {
    const done = task.status === 'done';

    return (
        <TableRow
            className={cn(
                'h-12 transition-colors duration-700',
                task.pending && 'animate-pulse',
                highlighted && 'bg-violet-100/70 dark:bg-violet-950/50',
            )}
            aria-busy={task.pending}
        >
            <TableCell className="pl-4">
                <Checkbox
                    checked={done}
                    disabled={!canEdit}
                    aria-label={done ? `Reopen ${task.title}` : `Complete ${task.title}`}
                    onCheckedChange={(checked) => actions.update(task, { status: checked ? 'done' : 'todo' })}
                    className="rounded-full data-checked:border-emerald-500 data-checked:bg-emerald-500"
                />
            </TableCell>
            <TableCell>
                <span className="flex items-center gap-2">
                    {task.pending ? (
                        <span className="truncate font-medium">{task.title}</span>
                    ) : (
                        <TaskLink
                            task={task}
                            project={project}
                            canEdit={canEdit}
                            className={cn(
                                'truncate font-medium hover:underline',
                                done && 'text-muted-foreground line-through',
                            )}
                        >
                            {task.title}
                        </TaskLink>
                    )}
                    {(task.comments_count ?? 0) > 0 && (
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                            <MessageSquare className="size-3" /> {task.comments_count}
                        </span>
                    )}
                </span>
            </TableCell>
            {canEdit ? (
                <>
                    <TableCell className="px-0">
                        <OptionSelect
                            variant="ghost"
                            options={statusOptions}
                            value={task.status}
                            aria-label={`Status of ${task.title}`}
                            onValueChange={(status) => actions.update(task, { status: status as TaskStatus })}
                        />
                    </TableCell>
                    <TableCell className="px-0">
                        <OptionSelect
                            variant="ghost"
                            options={priorityOptions}
                            value={task.priority}
                            aria-label={`Priority of ${task.title}`}
                            onValueChange={(priority) => actions.update(task, { priority: priority as Priority })}
                        />
                    </TableCell>
                    <TableCell className="px-0">
                        <DatePicker
                            variant="ghost"
                            value={task.due_on ?? ''}
                            overdue={isOverdue(task.due_on, task.completed_at)}
                            aria-label={`Due date of ${task.title}`}
                            onValueChange={(due) => actions.update(task, { due_on: due || null })}
                        />
                    </TableCell>
                    <TableCell className="px-0">
                        <OptionSelect
                            variant="ghost"
                            options={people}
                            value={task.assignee_id ? String(task.assignee_id) : ''}
                            aria-label={`Assignee of ${task.title}`}
                            onValueChange={(id) => actions.update(task, { assignee_id: id ? Number(id) : null })}
                        />
                    </TableCell>
                </>
            ) : (
                <>
                    <TableCell>
                        <StatusBadge status={task.status} />
                    </TableCell>
                    <TableCell>
                        <PriorityLabel priority={task.priority} />
                    </TableCell>
                    <TableCell>
                        <DueDate due={task.due_on} completed={task.completed_at} />
                    </TableCell>
                    <TableCell className="truncate text-muted-foreground">
                        {task.assignee?.name ?? 'Unassigned'}
                    </TableCell>
                </>
            )}
            <TableCell className="pr-3 text-right">
                <TaskMenu task={task} canDelete={canDelete} onDelete={() => actions.remove(task)} />
            </TableCell>
        </TableRow>
    );
}

/** Enter adds the task and keeps the cursor in the title, ready for the next one; Escape closes the row. */
function InlineNewTask({
    people,
    status,
    onAdd,
}: {
    people: ReturnType<typeof memberOptions>;
    status: TaskStatus;
    onAdd: (task: NewTask, onError: (errors: Record<string, string>) => void) => void;
}) {
    const [open, setOpen] = useState(false);
    const [data, setData] = useState<NewTask>(emptyTask);
    const [error, setError] = useState<string | null>(null);
    const title = useRef<HTMLInputElement>(null);

    const change = (changes: Partial<NewTask>) => setData((current) => ({ ...current, ...changes }));

    const start = () => {
        setData({ ...emptyTask, status });
        setError(null);
        setOpen(true);
    };

    const submit = () => {
        if (!data.title.trim()) return;
        const submitted = data;
        setData({ ...submitted, title: '' });
        setError(null);
        title.current?.focus();
        onAdd(submitted, (errors) => {
            setData(submitted);
            setError(Object.values(errors)[0] ?? 'The task wasn’t added.');
            setOpen(true);
        });
    };

    const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Enter') submit();
        if (event.key === 'Escape') setOpen(false);
    };

    if (!open) {
        return (
            <TableRow className="hover:bg-transparent">
                <TableCell colSpan={7} className="p-1">
                    <Button variant="ghost" className="w-full justify-start text-muted-foreground" onClick={start}>
                        <Plus /> Add a task
                    </Button>
                </TableCell>
            </TableRow>
        );
    }

    return (
        <>
            <TableRow className="h-12 bg-muted/30 hover:bg-muted/30">
                <TableCell className="pl-4 text-muted-foreground">
                    <Plus className="size-4" />
                </TableCell>
                <TableCell>
                    <Input
                        ref={title}
                        value={data.title}
                        autoFocus
                        maxLength={160}
                        placeholder="Task title, then Enter"
                        aria-label="New task title"
                        aria-invalid={error !== null}
                        onChange={(event) => change({ title: event.target.value })}
                        onKeyDown={onKeyDown}
                        className="h-8 bg-background"
                    />
                </TableCell>
                <TableCell className="px-0">
                    <OptionSelect
                        variant="ghost"
                        options={statusOptions}
                        value={data.status}
                        aria-label="New task status"
                        onValueChange={(value) => change({ status: value as TaskStatus })}
                    />
                </TableCell>
                <TableCell className="px-0">
                    <OptionSelect
                        variant="ghost"
                        options={priorityOptions}
                        value={data.priority}
                        aria-label="New task priority"
                        onValueChange={(value) => change({ priority: value as Priority })}
                    />
                </TableCell>
                <TableCell className="px-0">
                    <DatePicker
                        variant="ghost"
                        value={data.due_on}
                        disablePast
                        aria-label="New task due date"
                        onValueChange={(due_on) => change({ due_on })}
                    />
                </TableCell>
                <TableCell className="px-0">
                    <OptionSelect
                        variant="ghost"
                        options={people}
                        value={data.assignee_id}
                        aria-label="New task assignee"
                        onValueChange={(assignee_id) => change({ assignee_id })}
                    />
                </TableCell>
                <TableCell />
            </TableRow>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
                <TableCell colSpan={7} className="pl-4">
                    <span className="flex items-center gap-2">
                        <Button size="sm" onClick={submit} disabled={!data.title.trim()}>
                            Add task
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                        {error && <span className="text-xs text-destructive">{error}</span>}
                    </span>
                </TableCell>
            </TableRow>
        </>
    );
}
