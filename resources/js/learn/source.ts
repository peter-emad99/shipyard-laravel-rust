/**
 * Learning mode reads the app's real source files, so every snippet you see is the code that is
 * actually running. Vite bundles each file as a lazily-loaded raw string (`?raw`).
 */
const files = import.meta.glob<string>(
    [
        '/src/**/*.rs',
        '/database/**/*.rs',
        '/tests/**/*.rs',
        '/resources/js/**/*.{ts,tsx}',
        '/resources/views/**/*.html',
        '/Cargo.toml',
        '/.env.example',
        '/package.json',
    ],
    { query: '?raw', import: 'default' },
);

export interface CodeRef {
    /** Path from the project root, e.g. `src/http/handlers/projects.rs`. */
    path: string;
    /** Text found on the first line of the snippet. */
    anchor: string;
    /** Which match to use when the anchor appears more than once (1-based). */
    nth?: number;
    /** Take this many lines instead of matching braces. */
    lines?: number;
    /** A short caption shown above the snippet. */
    note?: string;
}

export interface Snippet {
    code: string;
    start: number;
    end: number;
    truncated: boolean;
}

const cache = new Map<string, string>();

export async function loadSource(path: string): Promise<string | null> {
    const cached = cache.get(path);
    if (cached !== undefined) return cached;

    const loader = files[`/${path}`];
    if (!loader) return null;

    const source = await loader();
    cache.set(path, source);
    return source;
}

export function sourceExists(path: string): boolean {
    return `/${path}` in files;
}

const MAX_LINES = 70;

/** Finds the anchor line, pulls in attributes/doc comments above it, then brace-matches to the end of the item. */
export function extractSnippet(source: string, ref: CodeRef): Snippet | null {
    const lines = source.split('\n');
    let seen = 0;
    const index = lines.findIndex((line) => line.includes(ref.anchor) && ++seen === (ref.nth ?? 1));
    if (index === -1) return null;

    let start = index;
    while (start > 0 && /^\s*(#\[|\/\/\/|\/\/|\/\*\*|\*)/.test(lines[start - 1])) start--;

    let end = index;
    if (ref.lines) {
        end = Math.min(lines.length - 1, index + ref.lines - 1);
    } else {
        let depth = 0;
        let opened = false;
        outer: for (let i = index; i < lines.length; i++) {
            const line = lines[i].replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/\/\/.*$/, '');
            for (const char of line) {
                if (char === '{' || char === '(' || char === '[') {
                    depth++;
                    if (char === '{') opened = true;
                } else if (char === '}' || char === ')' || char === ']') {
                    depth--;
                }
            }
            end = i;
            if (depth <= 0 && (opened || /[;,]\s*$/.test(line))) break outer;
        }
    }

    const truncated = end - start + 1 > MAX_LINES;
    if (truncated) end = start + MAX_LINES - 1;

    return { code: lines.slice(start, end + 1).join('\n'), start: start + 1, end: end + 1, truncated };
}

export function languageOf(path: string): 'rust' | 'tsx' | 'html' | 'toml' | 'text' {
    if (path.endsWith('.rs')) return 'rust';
    if (path.endsWith('.ts') || path.endsWith('.tsx')) return 'tsx';
    if (path.endsWith('.html')) return 'html';
    if (path.endsWith('.toml')) return 'toml';
    return 'text';
}
