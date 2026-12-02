import { InfiniteScroll, Link, router, usePage } from '@inertiajs/react';
import { Bell, CheckCheck } from 'lucide-react';

import { LocalTime } from '@/components/LocalTime';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Explain } from '@/learn/Explain';
import type { CursorPaginator, InboxItem } from '@/types';
import { cn } from 'cn';

export default function Index({ items }: { items: CursorPaginator<InboxItem> }) {
    const { unread } = usePage().props;

    return (
        <>
            <PageHeader
                title="Inbox"
                description="Delivered by the custom “inbox” notification channel. The unread badge updates live."
                actions={
                    <Explain id="inbox.read" inline>
                        <Button
                            variant="outline"
                            disabled={!unread}
                            onClick={() =>
                                router.post(
                                    '/notifications/read',
                                    {},
                                    { preserveScroll: true, optimistic: () => ({ unread: 0 }) },
                                )
                            }
                        >
                            <CheckCheck /> Mark all read
                        </Button>
                    </Explain>
                }
            />

            <Explain id="inbox.scroll" className="max-w-3xl">
                <Explain id="inbox.channel">
                    <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
                        {items.data.length === 0 ? (
                            <div className="grid justify-items-center gap-2 p-12 text-center text-sm text-muted-foreground">
                                <Bell className="size-8 opacity-40" />
                                Nothing here yet. Assign a task to someone, invite a member, or export a project.
                            </div>
                        ) : (
                            <InfiniteScroll
                                data="items"
                                buffer={200}
                                className="divide-y"
                                loading={() => (
                                    <p className="p-4 text-center text-xs text-muted-foreground">Loading more…</p>
                                )}
                            >
                                {items.data.map((item) => (
                                    <article
                                        key={item.id}
                                        className={cn(
                                            'flex gap-3 px-5 py-4',
                                            !item.read_at && 'bg-violet-50/60 dark:bg-violet-950/20',
                                        )}
                                    >
                                        <span
                                            className={cn(
                                                'mt-1.5 size-2 shrink-0 rounded-full',
                                                item.read_at ? 'bg-transparent' : 'bg-violet-600',
                                            )}
                                        />
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-medium">{item.title}</p>
                                            <p className="text-sm text-muted-foreground">{item.body}</p>
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                <LocalTime value={item.created_at} />
                                            </p>
                                        </div>
                                        {item.url && (
                                            <Link
                                                href={item.url}
                                                className="self-center text-sm font-medium text-violet-700 hover:underline dark:text-violet-300"
                                            >
                                                Open →
                                            </Link>
                                        )}
                                    </article>
                                ))}
                            </InfiniteScroll>
                        )}
                    </div>
                </Explain>
            </Explain>
        </>
    );
}
