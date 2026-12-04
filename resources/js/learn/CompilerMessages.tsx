import { Search } from 'lucide-react';
import { useState } from 'react';

import { PageLink } from '@/components/PageLink';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

import { renderInlineCode } from './CodeDrawer';
import { compilerMessages } from './language';
import { lessonUrl, outline } from './outline';

/** Paste part of an error, or its code, to find what it means. */
export function CompilerMessages() {
    const [query, setQuery] = useState('');
    const text = query.trim().toLowerCase();
    const rows = compilerMessages.filter(
        (row) =>
            !text || [row.code, row.message, row.meaning, row.fix].some((field) => field.toLowerCase().includes(text)),
    );

    return (
        <div className="grid gap-3">
            <div className="relative w-full sm:w-96">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Paste an error or a code, e.g. E0382 or “moved value”"
                    aria-label="Search compiler messages"
                    className="pl-8"
                />
            </div>
            <div className="rounded-xl border bg-card shadow-sm">
                <Table className="min-w-[860px]">
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-20 pl-4">Code</TableHead>
                            <TableHead>Message</TableHead>
                            <TableHead>What it means</TableHead>
                            <TableHead>Usual fix</TableHead>
                            <TableHead>Lesson</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {rows.map((row) => (
                            <TableRow key={row.code + row.message} className="*:whitespace-normal">
                                <TableCell className="pl-4 font-mono text-xs">{row.code || '—'}</TableCell>
                                <TableCell className="font-mono text-xs">{row.message}</TableCell>
                                <TableCell className="text-muted-foreground">{renderInlineCode(row.meaning)}</TableCell>
                                <TableCell className="text-muted-foreground">{renderInlineCode(row.fix)}</TableCell>
                                <TableCell className="text-xs">
                                    <PageLink
                                        href={lessonUrl(row.lesson)}
                                        className="underline-offset-2 hover:underline"
                                    >
                                        {outline[row.lesson as keyof typeof outline] ?? row.lesson}
                                    </PageLink>
                                </TableCell>
                            </TableRow>
                        ))}
                        {rows.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={5} className="pl-4 text-muted-foreground">
                                    Nothing matches. Try the error code, or run <code>rustc --explain</code> with it.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
