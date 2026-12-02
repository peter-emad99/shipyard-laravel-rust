import { cn } from 'cn';
import { initials } from '@/lib/format';
import type { UserSummary } from '@/types';

type Person = Pick<UserSummary, 'name'> & { avatar_url?: string | null };

export function Avatar({ user, className }: { user: Person; className?: string }) {
    if (user.avatar_url) {
        return (
            <img
                src={user.avatar_url}
                alt={user.name}
                title={user.name}
                className={cn('size-7 shrink-0 rounded-full object-cover ring-2 ring-background', className)}
            />
        );
    }

    return (
        <span
            title={user.name}
            className={cn(
                'inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-zinc-200 to-zinc-300 text-[10px] font-semibold text-zinc-700 ring-2 ring-background dark:from-zinc-700 dark:to-zinc-800 dark:text-zinc-200',
                className,
            )}
        >
            {initials(user.name)}
        </span>
    );
}
