import { Link } from '@inertiajs/react';
import { Archive } from 'lucide-react';

import { Explain } from '@/learn/Explain';

export default function ProjectArchived({ message }: { message: string }) {
    return (
        <Explain id="projects.edit" className="mx-auto mt-16 grid max-w-md justify-items-center gap-4 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                <Archive className="size-7" />
            </span>
            <h1 className="text-xl font-semibold">423 · Locked</h1>
            <p className="text-sm text-muted-foreground">{message}</p>
            <Link href="/projects?archived=true" className="text-sm font-medium underline">
                Go to archived projects
            </Link>
        </Explain>
    );
}
