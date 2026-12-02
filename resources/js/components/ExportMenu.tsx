import { router } from '@inertiajs/react';
import { Download } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

/** Mirrors `ExportProgress` in src/actions/export_progress.rs. */
type Progress = { state: 'writing'; percent: number } | { state: 'emailing' | 'done' | 'failed' };

export function ExportMenu({ base }: { base: string }) {
    const { progress, watch } = useExportProgress(`${base}/export`);

    const exportCsv = () =>
        router.post(
            `${base}/export`,
            {},
            { async: true, only: ['project'], preserveScroll: true, preserveUrl: true, onSuccess: watch },
        );

    return (
        <DropdownMenu>
            {/* A fixed width, so the changing label doesn't move the buttons beside it. */}
            <DropdownMenuTrigger
                render={<Button variant="outline" size="sm" className="w-32 tabular-nums" aria-live="polite" />}
            >
                <Download /> {label(progress)}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuGroup>
                    <DropdownMenuItem disabled={progress !== null} onClick={exportCsv}>
                        Email me a CSV
                    </DropdownMenuItem>
                    {/* A plain <a>: the response is a file, not a page. */}
                    <DropdownMenuItem render={<a href={`${base}/tasks`} />}>Download JSON</DropdownMenuItem>
                </DropdownMenuGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

const label = (progress: Progress | null) =>
    progress?.state === 'writing'
        ? `Writing ${progress.percent}%`
        : progress?.state === 'emailing'
          ? 'Emailing…'
          : 'Export';

/** Reads the server's event stream. Without closing it at the end, `EventSource` would connect again. */
function useExportProgress(url: string) {
    const [watching, setWatching] = useState(false);
    const [progress, setProgress] = useState<Progress | null>(null);

    useEffect(() => {
        if (!watching) return;
        const source = new EventSource(url);
        const stop = () => {
            setWatching(false);
            setProgress(null);
        };

        source.addEventListener('update', (event: MessageEvent<string>) => {
            if (event.data === '</stream>') return stop();
            const next = JSON.parse(event.data) as Progress;
            setProgress(next);
            if (next.state === 'done') toast.success('Your CSV is in your email.');
            if (next.state === 'failed') toast.error('The export failed. Your Inbox says why.');
        });
        source.addEventListener('error', stop);

        return () => source.close();
    }, [url, watching]);

    return { progress, watch: () => setWatching(true) };
}
