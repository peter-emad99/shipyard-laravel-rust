import { router } from '@inertiajs/react';
import { ExternalLink, MoreHorizontal, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { statuses } from '@/lib/format';
import type { Task, TaskStatus } from '@/types';

import { statusDot } from './options';

export function TaskMenu({
    task,
    canDelete,
    onMove,
    onDelete,
}: {
    task: Task;
    canDelete: boolean;
    onMove?: (status: TaskStatus) => void;
    onDelete: () => void;
}) {
    const [confirming, setConfirming] = useState(false);

    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger
                    render={
                        <Button
                            variant="ghost"
                            size="icon-sm"
                            disabled={task.pending}
                            aria-label={`Actions for ${task.title}`}
                        />
                    }
                >
                    <MoreHorizontal />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuGroup>
                        <DropdownMenuItem onClick={() => router.visit(`/tasks/${task.id}`)}>
                            <ExternalLink /> Open
                        </DropdownMenuItem>
                    </DropdownMenuGroup>
                    {onMove && (
                        <>
                            <DropdownMenuSeparator />
                            <DropdownMenuGroup>
                                <DropdownMenuLabel className="text-xs text-muted-foreground">Move to</DropdownMenuLabel>
                                {statuses
                                    .filter((status) => status.value !== task.status)
                                    .map((status) => (
                                        <DropdownMenuItem key={status.value} onClick={() => onMove(status.value)}>
                                            <span className={`size-2 rounded-full ${statusDot[status.value]}`} />
                                            {status.label}
                                        </DropdownMenuItem>
                                    ))}
                            </DropdownMenuGroup>
                        </>
                    )}
                    {canDelete && (
                        <>
                            <DropdownMenuSeparator />
                            <DropdownMenuGroup>
                                <DropdownMenuItem variant="destructive" onClick={() => setConfirming(true)}>
                                    <Trash2 /> Delete
                                </DropdownMenuItem>
                            </DropdownMenuGroup>
                        </>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>
            <ConfirmDialog
                open={confirming}
                onOpenChange={setConfirming}
                title={`Delete “${task.title}”?`}
                description="Its comments and files are deleted too. This can’t be undone."
                onConfirm={onDelete}
            />
        </>
    );
}
