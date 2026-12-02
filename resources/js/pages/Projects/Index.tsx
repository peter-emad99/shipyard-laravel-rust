import { router, useRemember } from '@inertiajs/react';
import { Archive, Search } from 'lucide-react';
import { useEffect, useRef } from 'react';

import { NewProjectDialog } from '@/components/NewProjectDialog';
import { PageHeader } from '@/components/PageHeader';
import { PageLink } from '@/components/PageLink';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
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
                        <Button
                            variant="outline"
                            nativeButton={false}
                            render={<PageLink href={filters.archived ? '/projects' : '/projects?archived=true'} />}
                        >
                            <Archive /> {filters.archived ? 'Show active' : 'Show archived'}
                        </Button>
                        <NewProjectDialog listed={!filters.archived && !filters.search} />
                    </>
                }
            />

            <Explain id="projects.index" className="grid gap-4">
                <div className="relative max-w-sm">
                    <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
                    <Input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Filter by name…"
                        aria-label="Filter by name"
                        className="bg-card pl-9"
                    />
                </div>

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
                                <PageLink
                                    key={project.id}
                                    href={project.pending ? '/projects' : `/projects/${project.slug}`}
                                    prefetch={!project.pending}
                                    aria-busy={project.pending}
                                    className="group overflow-hidden rounded-xl border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md aria-busy:pointer-events-none aria-busy:animate-pulse"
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
                                            <Progress value={progress} aria-label="Progress" />
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            Owned by {project.owner?.name ?? 'you'}
                                        </p>
                                    </div>
                                </PageLink>
                            );
                        })}
                    </div>
                )}
            </Explain>
        </>
    );
}
