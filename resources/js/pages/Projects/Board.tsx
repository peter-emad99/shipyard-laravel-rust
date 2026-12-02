import { Link, router } from '@inertiajs/react';
import { useState } from 'react';

import { Avatar } from '@/components/Avatar';
import { PageHeader } from '@/components/PageHeader';
import { DueDate, PriorityLabel } from '@/components/TaskBadges';
import { Explain } from '@/learn/Explain';
import { statuses } from '@/lib/format';
import type { Project, Task, TaskStatus } from '@/types';
import { cn } from 'cn';

interface Props {
    project: Project;
    can_update: boolean;
    tasks: Task[];
}

const columnTone: Record<TaskStatus, string> = {
    todo: 'border-t-zinc-400',
    in_progress: 'border-t-blue-500',
    review: 'border-t-amber-500',
    done: 'border-t-emerald-500',
};

export default function Board({ project, can_update, tasks }: Props) {
    const [dragging, setDragging] = useState<number | null>(null);
    const [over, setOver] = useState<TaskStatus | null>(null);

    const move = (taskId: number, status: TaskStatus) => {
        const task = tasks.find((t) => t.id === taskId);
        if (!task || task.status === status) return;

        // Only `status` is sent: `EditTask` fields are `Sometimes<T>`, so nothing else changes.
        router.patch(
            `/tasks/${taskId}`,
            { status },
            {
                preserveScroll: true,
                preserveState: true,
                only: ['tasks'],
                optimistic: (props) => ({
                    tasks: (props.tasks as Task[]).map((t) => (t.id === taskId ? { ...t, status } : t)),
                }),
            },
        );
    };

    return (
        <>
            <PageHeader
                title={`${project.name} · Board`}
                description={
                    can_update
                        ? 'Drag cards between columns. Everyone watching sees the move live.'
                        : 'Read-only: you are a viewer on this project.'
                }
                actions={
                    <Link href={`/projects/${project.slug}`} className="text-sm text-muted-foreground hover:underline">
                        ← List view
                    </Link>
                }
            />

            <Explain id="projects.board">
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    {statuses.map((column) => {
                        const cards = tasks.filter((task) => task.status === column.value);

                        return (
                            <section
                                key={column.value}
                                onDragOver={(event) => {
                                    if (!can_update) return;
                                    event.preventDefault();
                                    setOver(column.value);
                                }}
                                onDragLeave={() => setOver(null)}
                                onDrop={(event) => {
                                    event.preventDefault();
                                    setOver(null);
                                    const id = Number(event.dataTransfer.getData('text/plain'));
                                    if (id) move(id, column.value);
                                }}
                                className={cn(
                                    'flex min-h-96 flex-col gap-2 rounded-xl border border-t-4 bg-muted/40 p-3 transition',
                                    columnTone[column.value],
                                    over === column.value &&
                                        'bg-violet-50 ring-2 ring-violet-300 dark:bg-violet-950/40',
                                )}
                            >
                                <h2 className="flex items-center justify-between px-1 text-sm font-semibold">
                                    {column.label}
                                    <span className="rounded-full bg-background px-2 text-xs text-muted-foreground tabular-nums">
                                        {cards.length}
                                    </span>
                                </h2>
                                {cards.map((task) => (
                                    <article
                                        key={task.id}
                                        draggable={can_update}
                                        onDragStart={(event) => {
                                            event.dataTransfer.setData('text/plain', String(task.id));
                                            setDragging(task.id);
                                        }}
                                        onDragEnd={() => setDragging(null)}
                                        className={cn(
                                            'grid gap-2 rounded-lg border bg-card p-3 shadow-sm transition',
                                            can_update && 'cursor-grab active:cursor-grabbing',
                                            dragging === task.id && 'opacity-40',
                                        )}
                                    >
                                        <Link
                                            href={`/tasks/${task.id}`}
                                            className="text-sm leading-snug font-medium hover:underline"
                                        >
                                            {task.title}
                                        </Link>
                                        <div className="flex items-center gap-2">
                                            <PriorityLabel priority={task.priority} />
                                            <DueDate due={task.due_on} completed={task.completed_at} />
                                            <span className="ml-auto">
                                                {task.assignee && <Avatar user={task.assignee} className="size-6" />}
                                            </span>
                                        </div>
                                    </article>
                                ))}
                            </section>
                        );
                    })}
                </div>
            </Explain>
        </>
    );
}
