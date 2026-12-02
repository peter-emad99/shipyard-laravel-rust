import { Link, usePage } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { type FormEvent, useState } from 'react';

import { Avatar } from '@/components/Avatar';
import { DueDate, PriorityLabel } from '@/components/TaskBadges';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { emptyTask, type TaskActions } from '@/hooks/useTaskActions';
import { statuses } from '@/lib/format';
import type { Project, Task, TaskStatus } from '@/types';
import { cn } from 'cn';

import { TaskMenu } from './TaskMenu';

const columnTone: Record<TaskStatus, string> = {
    todo: 'border-t-zinc-400',
    in_progress: 'border-t-blue-500',
    review: 'border-t-amber-500',
    done: 'border-t-emerald-500',
};

export function TaskBoard({
    tasks,
    project,
    canEdit,
    canManage,
    actions,
}: {
    tasks: Task[];
    project: Project;
    canEdit: boolean;
    canManage: boolean;
    actions: TaskActions;
}) {
    const me = usePage().props.auth.user;
    const [dragging, setDragging] = useState<number | null>(null);
    const [over, setOver] = useState<TaskStatus | null>(null);

    const editable = (task: Task) => (canEdit || task.assignee_id === me?.id) && !task.pending;

    const drop = (id: number, status: TaskStatus) => {
        const task = tasks.find((row) => row.id === id);
        if (task && task.status !== status) actions.update(task, { status });
    };

    return (
        <div data-task-board className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {statuses.map((column) => {
                const cards = tasks.filter((task) => task.status === column.value);

                return (
                    <section
                        key={column.value}
                        aria-label={column.label}
                        onDragOver={(event) => {
                            event.preventDefault();
                            setOver(column.value);
                        }}
                        onDragLeave={() => setOver(null)}
                        onDrop={(event) => {
                            event.preventDefault();
                            setOver(null);
                            drop(Number(event.dataTransfer.getData('text/plain')), column.value);
                        }}
                        className={cn(
                            'flex min-h-72 flex-col gap-2 rounded-xl border border-t-4 bg-muted/40 p-3 transition-colors',
                            columnTone[column.value],
                            over === column.value && 'bg-accent ring-2 ring-ring',
                        )}
                    >
                        <h2 className="flex items-center justify-between px-1 text-sm font-semibold">
                            {column.label}
                            <Badge variant="secondary" className="tabular-nums">
                                {cards.length}
                            </Badge>
                        </h2>
                        {cards.map((task) => (
                            <Card
                                key={task.id}
                                draggable={editable(task)}
                                onDragStart={(event) => {
                                    event.dataTransfer.setData('text/plain', String(task.id));
                                    setDragging(task.id);
                                }}
                                onDragEnd={() => setDragging(null)}
                                className={cn(
                                    'gap-2 rounded-lg p-3',
                                    editable(task) && 'cursor-grab active:cursor-grabbing',
                                    dragging === task.id && 'opacity-40',
                                    task.pending && 'animate-pulse',
                                )}
                            >
                                <div className="flex items-start gap-2">
                                    {task.pending ? (
                                        <span className="flex-1 text-sm leading-snug font-medium">{task.title}</span>
                                    ) : (
                                        <Link
                                            href={`/tasks/${task.id}`}
                                            prefetch
                                            draggable={false}
                                            className="flex-1 text-sm leading-snug font-medium hover:underline"
                                        >
                                            {task.title}
                                        </Link>
                                    )}
                                    <TaskMenu
                                        task={task}
                                        canDelete={canManage || task.creator_id === me?.id}
                                        onMove={
                                            editable(task) ? (status) => actions.update(task, { status }) : undefined
                                        }
                                        onDelete={() => actions.remove(task)}
                                    />
                                </div>
                                <div className="flex items-center gap-2">
                                    <PriorityLabel priority={task.priority} />
                                    <DueDate due={task.due_on} completed={task.completed_at} />
                                    <span className="ml-auto">
                                        {task.assignee && <Avatar user={task.assignee} className="size-6" />}
                                    </span>
                                </div>
                            </Card>
                        ))}
                        {canEdit && (
                            <Composer
                                label={column.label}
                                onAdd={(title, onError) =>
                                    actions.add({ ...emptyTask, title, status: column.value }, project.id, onError)
                                }
                            />
                        )}
                    </section>
                );
            })}
        </div>
    );
}

function Composer({
    label,
    onAdd,
}: {
    label: string;
    onAdd: (title: string, onError: (errors: Record<string, string>) => void) => void;
}) {
    const [open, setOpen] = useState(false);
    const [title, setTitle] = useState('');
    const [error, setError] = useState<string | null>(null);

    const submit = (event?: FormEvent) => {
        event?.preventDefault();
        const submitted = title.trim();
        if (!submitted) return;
        setTitle('');
        setError(null);
        onAdd(submitted, (errors) => {
            setTitle(submitted);
            setError(Object.values(errors)[0] ?? 'The task wasn’t added.');
            setOpen(true);
        });
    };

    if (!open) {
        return (
            <Button
                variant="ghost"
                size="sm"
                className="justify-start text-muted-foreground"
                onClick={() => setOpen(true)}
            >
                <Plus /> Add a task
            </Button>
        );
    }

    return (
        <form onSubmit={submit} className="grid gap-2">
            <Textarea
                value={title}
                autoFocus
                maxLength={160}
                placeholder="Task title, then Enter"
                aria-label={`New task in ${label}`}
                aria-invalid={error !== null}
                className="min-h-16 bg-card"
                onChange={(event) => setTitle(event.target.value.replace(/\n/g, ' '))}
                onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                        event.preventDefault();
                        submit();
                    }
                    if (event.key === 'Escape') setOpen(false);
                }}
            />
            {error && <p className="text-xs text-destructive">{error}</p>}
            <div className="flex gap-2">
                <Button type="submit" size="sm" disabled={!title.trim()}>
                    Add
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>
                    Cancel
                </Button>
            </div>
        </form>
    );
}
