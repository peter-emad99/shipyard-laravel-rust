import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

import { highlight } from './highlight';
import { language } from './language';
import { SyntaxChips } from './SyntaxChips';

/** A highlighted snippet with a copy button. Rust snippets also list the Rust-only marks they use. */
export function Code({
    code,
    language: name = language.code,
    chips = true,
}: {
    code: string;
    language?: string;
    chips?: boolean;
}) {
    return (
        <div className="grid min-w-0 gap-1.5">
            <div className="group relative min-w-0">
                <pre className="min-w-0 overflow-x-auto rounded-lg bg-zinc-950 p-3 pr-10 text-xs leading-relaxed text-zinc-100">
                    <code>{name === 'text' ? code : highlight(code, name)}</code>
                </pre>
                <CopyButton text={code} />
            </div>
            {chips && name === language.code && <SyntaxChips code={code} />}
        </div>
    );
}

export function CopyButton({ text, className }: { text: string; className?: string }) {
    const [copied, setCopied] = useState(false);

    const copy = () => {
        void navigator.clipboard?.writeText(text).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        });
    };

    return (
        <button
            type="button"
            onClick={copy}
            title={copied ? 'Copied' : 'Copy'}
            aria-label={copied ? 'Copied' : 'Copy code'}
            className={
                className ??
                'absolute top-1.5 right-1.5 rounded p-1 text-zinc-500 opacity-60 group-hover:opacity-100 hover:bg-zinc-800 hover:text-zinc-100 focus-visible:opacity-100'
            }
        >
            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
        </button>
    );
}
