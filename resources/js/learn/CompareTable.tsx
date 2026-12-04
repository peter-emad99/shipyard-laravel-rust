import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

import type { Comparison } from './behaviour';
import { renderInlineCode } from './CodeDrawer';
import { language } from './language';

export function CompareTable({ rows }: { rows: Comparison[] }) {
    return (
        <div className="rounded-xl border bg-card shadow-sm">
            <Table className="min-w-[720px]">
                <TableHeader>
                    <TableRow>
                        <TableHead className="pl-4" />
                        <TableHead>PHP</TableHead>
                        <TableHead>JavaScript</TableHead>
                        <TableHead>{language.name}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {rows.map((row) => (
                        <TableRow key={row.topic} className="align-top *:whitespace-normal">
                            <TableCell className="pl-4 font-medium">{renderInlineCode(row.topic)}</TableCell>
                            <TableCell className="text-muted-foreground">{renderInlineCode(row.php || '—')}</TableCell>
                            <TableCell className="text-muted-foreground">{renderInlineCode(row.js)}</TableCell>
                            <TableCell>{renderInlineCode(row.rust)}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
