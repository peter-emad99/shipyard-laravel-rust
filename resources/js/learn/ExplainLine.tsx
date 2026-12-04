import { ArrowRight, Copy, Eye, Shuffle } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

import { renderInlineCode } from './CodeDrawer';
import { symbols } from './decode';
import { marksIn } from './rustOnly';
import { SyntaxChips } from './SyntaxChips';

/** Paste any Rust: see which Rust-only marks it uses, and copy a prompt that asks for a piece-by-piece reading. */
export function ExplainLine() {
    const [code, setCode] = useState('let Some(file) = field.value.and_then(|value| value.as_file()) else {');
    const [copied, setCopied] = useState(false);
    const found = marksIn(code);

    const prompt = `Explain this Rust code piece by piece, for someone who knows PHP and JavaScript. For each symbol, say how to read it aloud, and point out anything that has no PHP equivalent${found.length ? ` (it uses: ${found.map((mark) => mark.label).join(', ')})` : ''}. Don’t rewrite it.\n\n${code}`;

    return (
        <div className="grid gap-3 rounded-xl border bg-card p-4 shadow-sm">
            <Textarea
                rows={3}
                value={code}
                onChange={(event) => setCode(event.target.value)}
                className="font-mono text-xs"
                aria-label="Rust code to explain"
                placeholder="Paste a line of Rust from anywhere"
            />
            {found.length > 0 ? (
                <SyntaxChips code={code} />
            ) : (
                <p className="text-xs text-muted-foreground">
                    No Rust-only marks found. Everything here reads like PHP.
                </p>
            )}
            <Button
                variant="outline"
                size="sm"
                className="justify-self-start"
                onClick={() =>
                    void navigator.clipboard?.writeText(prompt).then(() => {
                        setCopied(true);
                        setTimeout(() => setCopied(false), 1500);
                    })
                }
            >
                <Copy /> {copied ? 'Copied' : 'Copy a prompt to ask an agent'}
            </Button>
        </div>
    );
}

/** One symbol at a time: say what it means, then flip. */
export function SymbolCards() {
    const [order, setOrder] = useState(() => symbols.map((_, index) => index));
    const [position, setPosition] = useState(0);
    const [flipped, setFlipped] = useState(false);
    const card = symbols[order[position]];

    const next = () => {
        setFlipped(false);
        setPosition((position + 1) % order.length);
    };

    return (
        <div className="grid justify-items-start gap-3 rounded-xl border bg-card p-4 shadow-sm">
            <p className="text-xs text-muted-foreground tabular-nums">
                Card {position + 1} of {order.length}
            </p>
            <p className="font-mono text-3xl font-semibold text-violet-700 dark:text-violet-300">{card.symbol}</p>
            <p className="font-mono text-sm text-muted-foreground">{card.example}</p>
            {flipped ? (
                <p className="text-sm">{renderInlineCode(card.read)}</p>
            ) : (
                <p className="text-sm text-muted-foreground">How do you read it aloud?</p>
            )}
            <div className="flex flex-wrap gap-2">
                {!flipped && (
                    <Button size="sm" variant="outline" onClick={() => setFlipped(true)}>
                        <Eye /> Flip
                    </Button>
                )}
                <Button size="sm" onClick={next}>
                    Next <ArrowRight />
                </Button>
                <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                        setOrder([...order].sort(() => Math.random() - 0.5));
                        setPosition(0);
                        setFlipped(false);
                    }}
                >
                    <Shuffle /> Shuffle
                </Button>
            </div>
        </div>
    );
}
