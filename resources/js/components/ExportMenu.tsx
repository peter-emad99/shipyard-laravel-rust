import { router } from '@inertiajs/react';
import { Download } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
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
            <DropdownMenuTrigger asChild>
                {/* A fixed width, so the changing label doesn't move the buttons beside it. */}
                <Button variant="outline" size="sm" className="w-32 tabular-nums" aria-live="polite">
                    <Download /> {label(progress)}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuItem disabled={progress !== null} onSelect={exportCsv}>
                    Email me a CSV
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    {/* A plain <a>: the response is a file, not a page. */}
                    <a href={`${base}/tasks`}>Download JSON</a>
                </DropdownMenuItem>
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
