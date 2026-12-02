import { Link, router, useRemember } from '@inertiajs/react';
import { Search } from 'lucide-react';
import type { FormEvent } from 'react';

import { PageHeader, Panel } from '@/components/PageHeader';
import { StatusBadge } from '@/components/TaskBadges';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Explain } from '@/learn/Explain';
import { colorDot } from '@/lib/format';
import type { Project, Task } from '@/types';
import { cn } from 'cn';

interface Props {
    search: { q: string };
    tasks: Task[] | null;
    projects: Project[] | null;
}

export default function Index({ search, tasks, projects }: Props) {
    const [q, setQ] = useRemember(search.q, 'search.q');

    const submit = (event: FormEvent) => {
        event.preventDefault();
        router.get('/search', { q }, { preserveState: true });
    };

    return (
        <>
            <PageHeader
                title="Search"
                description="Tasks are searched through the configured search engine; projects with a name match."
            />
            <Explain id="search.index" className="grid max-w-3xl gap-6">
                <form onSubmit={submit} className="flex gap-2">
                    <label className="relative flex-1">
                        <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
                        <Input
                            value={q}
                            onChange={(event) => setQ(event.target.value)}
                            placeholder="Try “page”, “redirects”, or “queues”…"
                            className="bg-card pl-9"
                            autoFocus
                        />
                    </label>
                    <Button type="submit">Search</Button>
                </form>

                {tasks && projects && (
                    <>
                        <Panel title={`Projects (${projects.length})`}>
                            {projects.length === 0 ? (
                                <p className="text-sm text-muted-foreground">No matching projects.</p>
                            ) : (
                                <ul className="grid gap-2">
                                    {projects.map((project) => (
                                        <li key={project.id}>
                                            <Link
                                                href={`/projects/${project.slug}`}
                                                className="flex items-center gap-2 text-sm hover:underline"
                                            >
                                                <span className={cn('size-2 rounded-full', colorDot[project.color])} />{' '}
                                                {project.name}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </Panel>
                        <Panel title={`Tasks (${tasks.length})`}>
                            {tasks.length === 0 ? (
                                <p className="text-sm text-muted-foreground">No matching tasks.</p>
                            ) : (
                                <ul className="divide-y">
                                    {tasks.map((task) => (
                                        <li key={task.id}>
                                            <Link
                                                href={`/tasks/${task.id}`}
                                                className="flex items-center gap-3 py-2 hover:bg-accent/40"
                                            >
                                                <span className="min-w-0 flex-1">
                                                    <span className="block truncate text-sm font-medium">
                                                        {task.title}
                                                    </span>
                                                    <span className="block truncate text-xs text-muted-foreground">
                                                        {task.project?.name} · {task.body}
                                                    </span>
                                                </span>
                                                <StatusBadge status={task.status} />
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </Panel>
                    </>
                )}
            </Explain>
        </>
    );
}
