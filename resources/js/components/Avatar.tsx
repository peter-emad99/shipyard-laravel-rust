import { Avatar as AvatarRoot, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { initials } from '@/lib/format';
import type { UserSummary } from '@/types';
import { cn } from 'cn';

type Person = Pick<UserSummary, 'name'> & { avatar_url?: string | null };

export function Avatar({ user, className }: { user: Person; className?: string }) {
    return (
        <AvatarRoot title={user.name} className={cn('size-7 ring-2 ring-background', className)}>
            {user.avatar_url && <AvatarImage src={user.avatar_url} alt={user.name} className="object-cover" />}
            <AvatarFallback className="bg-muted text-[11px] font-medium text-muted-foreground">
                {initials(user.name)}
            </AvatarFallback>
        </AvatarRoot>
    );
}
