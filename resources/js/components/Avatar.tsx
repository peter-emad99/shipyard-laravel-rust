import { Avatar as AvatarRoot, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { initials } from '@/lib/format';
import type { UserSummary } from '@/types';
import { cn } from 'cn';

type Person = Pick<UserSummary, 'name'> & { avatar_url?: string | null };

export function Avatar({ user, className }: { user: Person; className?: string }) {
    return (
        <AvatarRoot title={user.name} className={cn('size-7 ring-2 ring-background', className)}>
            {user.avatar_url && <AvatarImage src={user.avatar_url} alt={user.name} className="object-cover" />}
            <AvatarFallback className="bg-gradient-to-br from-zinc-200 to-zinc-300 text-[10px] font-semibold text-zinc-700 dark:from-zinc-700 dark:to-zinc-800 dark:text-zinc-200">
                {initials(user.name)}
            </AvatarFallback>
        </AvatarRoot>
    );
}
