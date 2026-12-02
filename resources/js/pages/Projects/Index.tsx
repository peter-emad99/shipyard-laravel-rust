import { Link, router, useRemember } from '@inertiajs/react';
import { Archive, Plus, Search } from 'lucide-react';
import { useEffect, useRef } from 'react';

import { PageHeader } from '@/components/PageHeader';
import { Input } from '@/components/ui/input';
import { Explain } from '@/learn/Explain';
import { colorBar } from '@/lib/format';
import type { Project } from '@/types';
import { cn } from 'cn';

interface Props {
    projects: Project[];
    filters: { search: string; archived: boolean };
}

export default function Index({ projects, filters }: Props) {
    // useRemember keeps the typed text when you navigate away and press Back.
    const [search, setSearch] = useRemember(filters.search, 'projects.search');
    const first = useRef(true);

    useEffect(() => {
        if (first.current) {
            first.current = false;
            return;
        }
        const timer = setTimeout(() => {
            router.get(
                '/projects',
                { search: search || undefined, archived: filters.archived || undefined },
                { preserveState: true, replace: true, only: ['projects', 'filters'] },
            );
        }, 250);
        return () => clearTimeout(timer);
    }, [search, filters.archived]);

    return (
        <>
            <PageHeader
                title="Projects"
                description={filters.archived ? 'Archived projects you belong to.' : 'Everything you are a member of.'}
                actions={
                    <>
                        <Link
                            href={filters.archived ? '/projects' : '/projects?archived=true'}
                            className="inline-flex items-center gap-1.5 rounded-md border bg-card px-3 py-2 text-sm"
                        >
                            <Archive className="size-4" /> {filters.archived ? 'Show active' : 'Show archived'}
                        </Link>
                        <Link
                            href="/projects/create"
                            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"
                        >
                            <Plus className="size-4" /> New project
                        </Link>
                    </>
                }
            />

            <Explain id="projects.index" className="grid gap-4">
                <label className="relative max-w-sm">
                    <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
                    <Input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Filter by name…"
                        className="bg-card pl-9"
                    />
                </label>

                {projects.length === 0 ? (
                    <p className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
                        No projects match.
                    </p>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {projects.map((project) => {
                            const total = project.tasks_count ?? 0;
                            const open = project.open_tasks_count ?? 0;
                            const progress = total ? Math.round(((total - open) / total) * 100) : 0;

                            return (
                                <Link
                                    key={project.id}
                                    href={`/projects/${project.slug}`}
                                    prefetch
                                    className="group overflow-hidden rounded-xl border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                                >
                                    <div className={cn('h-1.5 bg-gradient-to-r', colorBar[project.color])} />
                                    <div className="grid gap-3 p-5">
                                        <div>
                                            <h2 className="font-semibold group-hover:underline">{project.name}</h2>
                                            <p className="line-clamp-2 text-sm text-muted-foreground">
                                                {project.description || 'No description.'}
                                            </p>
                                        </div>
                                        <div className="grid gap-1.5">
                                            <div className="flex justify-between text-xs text-muted-foreground">
                                                <span>
                                                    {open} open of {total}
                                                </span>
                                                <span>{progress}%</span>
                                            </div>
                                            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                                                <div
                                                    className={cn('h-full bg-gradient-to-r', colorBar[project.color])}
                                                    style={{ width: `${progress}%` }}
                                                />
                                            </div>
                                        </div>
                                        <p className="text-xs text-muted-foreground">Owned by {project.owner?.name}</p>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                )}
            </Explain>
        </>
    );
}
