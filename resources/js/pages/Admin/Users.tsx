import { router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';

import { Avatar } from '@/components/Avatar';
import { PageHeader } from '@/components/PageHeader';
import { Pagination } from '@/components/Pagination';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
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
                    <Table>
                        <TableHeader className="bg-muted/40 text-xs">
                            <TableRow>
                                <TableHead className="px-4 py-2 font-medium">User</TableHead>
                                <TableHead className="px-4 py-2 font-medium">Projects</TableHead>
                                <TableHead className="px-4 py-2 font-medium">Assigned tasks</TableHead>
                                <TableHead className="px-4 py-2 font-medium">Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {users.data.map((user) => (
                                <TableRow key={user.id}>
                                    <TableCell className="px-4 py-2.5">
                                        <span className="flex items-center gap-2">
                                            <Avatar user={user} />
                                            <span>
                                                <span className="block font-medium">{user.name}</span>
                                                <span className="text-xs text-muted-foreground">{user.email}</span>
                                            </span>
                                        </span>
                                    </TableCell>
                                    <TableCell className="px-4 py-2.5 tabular-nums">{user.projects_count}</TableCell>
                                    <TableCell className="px-4 py-2.5 tabular-nums">
                                        {user.assigned_tasks_count}
                                    </TableCell>
                                    <TableCell className="px-4 py-2.5">
                                        <span className="flex gap-1">
                                            {user.is_admin && <Badge>admin</Badge>}
                                            {!user.email_verified_at && <Badge variant="outline">unverified</Badge>}
                                        </span>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
                <Pagination paginator={users} />
            </Explain>
        </>
    );
}
