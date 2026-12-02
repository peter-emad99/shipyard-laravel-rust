import { router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';

import { Avatar } from '@/components/Avatar';
import { PageHeader } from '@/components/PageHeader';
import { Pagination } from '@/components/Pagination';
import { Input } from '@/components/ui/input';
import { Explain } from '@/learn/Explain';
import type { Paginator, User } from '@/types';

type Row = User & { projects_count: number; assigned_tasks_count: number };

export default function Users({ users, filters }: { users: Paginator<Row>; filters: { search: string | null } }) {
    const [search, setSearch] = useState(filters.search ?? '');

    const submit = (event: FormEvent) => {
        event.preventDefault();
        router.get('/admin/users', { search: search || undefined }, { preserveState: true });
    };

    return (
        <>
            <PageHeader title="Users" description={`${users.total} people have signed up.`} />
            <Explain id="admin.users" className="grid gap-4">
                <form onSubmit={submit} className="max-w-sm">
                    <Input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search name or email, press Enter"
                        className="bg-card"
                    />
                </form>
                <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
                    <table className="w-full text-sm">
                        <thead className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                            <tr>
                                <th className="px-4 py-2 font-medium">User</th>
                                <th className="px-4 py-2 font-medium">Projects</th>
                                <th className="px-4 py-2 font-medium">Assigned tasks</th>
                                <th className="px-4 py-2 font-medium">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {users.data.map((user) => (
                                <tr key={user.id}>
                                    <td className="px-4 py-2.5">
                                        <span className="flex items-center gap-2">
                                            <Avatar user={user} />
                                            <span>
                                                <span className="block font-medium">{user.name}</span>
                                                <span className="text-xs text-muted-foreground">{user.email}</span>
                                            </span>
                                        </span>
                                    </td>
                                    <td className="px-4 py-2.5 tabular-nums">{user.projects_count}</td>
                                    <td className="px-4 py-2.5 tabular-nums">{user.assigned_tasks_count}</td>
                                    <td className="px-4 py-2.5">
                                        <span className="flex gap-1">
                                            {user.is_admin && (
                                                <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs text-violet-800">
                                                    admin
                                                </span>
                                            )}
                                            {!user.email_verified_at && (
                                                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                                                    unverified
                                                </span>
                                            )}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <Pagination paginator={users} />
            </Explain>
        </>
    );
}
