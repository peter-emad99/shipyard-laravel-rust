import { useState } from 'react';

import { cn } from 'cn';

import type { Decoded } from './decode';
import { highlight } from './highlight';
import { language } from './language';

export function Decoder({ snippet }: { snippet: Decoded }) {
    const [selected, setSelected] = useState(() => snippet.pieces.findIndex((piece) => piece.note));

    return (
        <article className="grid grid-cols-1 overflow-hidden rounded-xl border bg-card shadow-sm">
            <h3 className="border-b px-4 py-2 text-sm font-medium">
                {snippet.title} <span className="font-mono text-xs text-muted-foreground">{snippet.path}</span>
            </h3>
            <pre className="overflow-x-auto bg-zinc-950 p-4 text-xs leading-6 text-zinc-100">
                <code>
                    {snippet.pieces.map((piece, index) =>
                        piece.note ? (
                            <button
                                key={index}
                                type="button"
                                aria-pressed={index === selected}
                                onClick={() => setSelected(index)}
                                className={cn(
                                    'rounded border-b border-dotted border-violet-400 hover:bg-violet-900',
                                    index === selected && 'bg-violet-700 hover:bg-violet-700',
                                )}
                            >
                                {highlight(piece.text, language.code)}
                            </button>
                        ) : (
                            <span key={index}>{highlight(piece.text, language.code)}</span>
                        ),
                    )}
                </code>
            </pre>
            <p className="min-h-16 p-4 text-sm" aria-live="polite">
                <code className="mr-2 rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                    {snippet.pieces[selected].text}
                </code>
                {snippet.pieces[selected].note}
            </p>
        </article>
    );
}
