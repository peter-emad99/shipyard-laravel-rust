// Checks that the Learn Rust course and the Learning hub still tell the truth:
// predictions print what the page says, broken code fails with the error it shows,
// decoded snippets match the source, and every code reference resolves.
//
//   npm run check:learning            all checks
//   npm run check:learning -- --fast  skip compiling Rust
//   npm run check:learning -- --links also fetch every documentation link

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { register } from 'node:module';
import path from 'node:path';

// The learning files import each other without extensions, the way Vite does.
register(
    'data:text/javascript,' +
        encodeURIComponent(
            'export async function resolve(s, c, next) {' +
                "  if (/^\\.\\.?\\//.test(s) && !/\\.[a-z]+$/.test(s)) { try { return await next(s + '.ts', c); } catch {} }" +
                '  return next(s, c);' +
                '}',
        ),
);

const root = path.resolve(import.meta.dirname, '..');
const learn = (file) => import(path.join(root, 'resources/js/learn', file));
const args = new Set(process.argv.slice(2));

const { outline } = await learn('outline.ts');
const { lessons } = await learn('course.ts');
const { behaviour } = await learn('behaviour.ts');
const { decoded, symbols } = await learn('decode.ts');
const { concepts, compilerMessages } = await learn('language.ts');
const { hubLessons } = await learn('hubLinks.ts');
const { stories } = await learn('stories.ts');
const { tours } = await learn('tours.ts');
const { topics } = await learn('registry.ts');
const { scopes } = await learn('scopes.ts');
const hub = await learn('lessons.ts');
const rustOnly = await learn('rustOnly.ts');
const { inertiaConcepts, layers } = await learn('inertia.ts');

const failures = [];
const fail = (where, message) => failures.push(`${where}: ${message}`);
let checks = 0;

// ─── Code references ────────────────────────────────────────────────────────

// Mirrors the glob in resources/js/learn/source.ts: a file outside it can't be shown on the page.
const servable = (file) =>
    /^(src|database|tests)\/.+\.rs$/.test(file) ||
    /^resources\/js\/.+\.tsx?$/.test(file) ||
    /^resources\/views\/.+\.html$/.test(file) ||
    ['Cargo.toml', '.env.example', 'package.json'].includes(file);

const read = (file) => {
    const full = path.join(root, file);
    return fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : null;
};

function* refsIn(value, where) {
    if (Array.isArray(value)) {
        for (const [index, item] of value.entries()) yield* refsIn(item, `${where}[${index}]`);
    } else if (value && typeof value === 'object') {
        if (typeof value.path === 'string' && typeof value.anchor === 'string') yield { ref: value, where };
        for (const [key, item] of Object.entries(value)) yield* refsIn(item, `${where}.${key}`);
    }
}

const sources = { course: lessons, concepts, topics, scopes, hub, rustOnly, inertia: inertiaConcepts };

for (const concept of inertiaConcepts) {
    for (const id of concept.topics) {
        checks++;
        if (!topics.some((topic) => topic.id === id)) fail(`inertia.${concept.id}`, `unknown hub topic ${id}`);
    }
    checks++;
    if (!layers.some((layer) => layer.id === concept.section))
        fail(`inertia.${concept.id}`, `unknown layer ${concept.section}`);
}
for (const layer of layers) {
    for (const file of layer.files) {
        checks++;
        if (read(file) === null) fail(`inertia layer ${layer.id}`, `file not found: ${file}`);
    }
}
for (const [name, value] of Object.entries(sources)) {
    for (const { ref, where } of refsIn(value, name)) {
        checks++;
        const label = `${where} (${ref.path})`;
        if (!servable(ref.path)) {
            fail(label, 'the page can’t load this file (see the glob in source.ts)');
            continue;
        }
        const source = read(ref.path);
        if (source === null) {
            fail(label, 'file not found');
            continue;
        }
        const found = source.split('\n').filter((line) => line.includes(ref.anchor)).length;
        if (found < (ref.nth ?? 1)) fail(label, `anchor not found: ${JSON.stringify(ref.anchor)}`);
    }
}

for (const lesson of lessons) {
    checks++;
    if (read(lesson.change.path) === null) fail(`course.${lesson.id}.change`, `file not found: ${lesson.change.path}`);
    for (const exercise of [`${lesson.id}.rs`, `${lesson.id}_fix.rs`]) {
        checks++;
        if (read(`learn-rust/tests/${exercise}`) === null)
            fail(`course.${lesson.id}`, `missing learn-rust/tests/${exercise}`);
        if (read(`learn-rust/solutions/${exercise}`) === null)
            fail(`course.${lesson.id}`, `missing learn-rust/solutions/${exercise}`);
    }
    for (const concept of lesson.concepts) {
        checks++;
        if (!concepts.some((item) => item.id === concept)) fail(`course.${lesson.id}`, `unknown concept ${concept}`);
    }
}

// ─── Lesson lists agree ─────────────────────────────────────────────────────

const ids = Object.keys(outline);
const sameList = (where, list) => {
    checks++;
    if (list.join() !== ids.join()) fail(where, `lessons ${list.join(', ')} don’t match outline.ts ${ids.join(', ')}`);
};
sameList(
    'course.ts',
    lessons.map((lesson) => lesson.id),
);
// Order doesn’t matter in behaviour.ts, only that every lesson is there.
sameList(
    'behaviour.ts',
    ids.filter((id) => id in behaviour).concat(Object.keys(behaviour).filter((id) => !(id in outline))),
);
checks++;
for (const id of ids) if (!(id in behaviour)) fail('behaviour.ts', `no entry for ${id}`);
const routes = read('src/routes/web.rs');
const routeBlock = routes.match(/const LESSONS[^=]*=\s*\[([\s\S]*?)\];/);
sameList('src/routes/web.rs LESSONS', routeBlock ? [...routeBlock[1].matchAll(/\("([a-z]+)"/g)].map((m) => m[1]) : []);
for (const [, id, title] of routeBlock ? routeBlock[1].matchAll(/\("([a-z]+)",\s*"([^"]+)"\)/g) : []) {
    checks++;
    if (outline[id] !== title)
        fail('src/routes/web.rs LESSONS', `${id} is titled “${title}”, outline.ts says “${outline[id]}”`);
}

// ─── Links between lessons, the hub and the reference ──────────────────────

for (const [topic, lessonIds] of Object.entries(hubLessons)) {
    checks++;
    if (!topics.some((item) => item.id === topic)) fail(`hubLinks.ts ${topic}`, 'unknown hub topic');
    for (const id of lessonIds) if (!(id in outline)) fail(`hubLinks.ts ${topic}`, `unknown lesson ${id}`);
}
for (const tour of tours) {
    for (const stop of tour.stops) {
        checks++;
        for (const id of stop.lessons)
            if (!(id in outline)) fail(`tour ${tour.id} “${stop.title}”`, `unknown lesson ${id}`);
    }
}
for (const id of Object.keys(stories)) {
    checks++;
    if (!(id in outline)) fail(`stories.ts ${id}`, 'unknown lesson');
}
for (const row of compilerMessages) {
    checks++;
    if (!(row.lesson in outline)) fail(`compiler message ${row.code || row.message}`, `unknown lesson ${row.lesson}`);
    if (row.code && !args.has('--fast')) {
        const explain = spawnSync('rustc', ['--explain', row.code], { encoding: 'utf8' });
        if (explain.status !== 0) fail(`compiler message ${row.code}`, 'rustc --explain doesn’t know this code');
    }
}

// ─── Decoded snippets match the source ──────────────────────────────────────

const squash = (text) => text.replace(/\s+/g, '');
const decodable = [...decoded, ...(rustOnly?.decoded ?? [])];
for (const snippet of decodable) {
    checks++;
    const where = `decode “${snippet.title}” (${snippet.path})`;
    const source = read(snippet.path);
    if (source === null) {
        fail(where, 'file not found');
        continue;
    }
    const plain = snippet.pieces.map((piece) => piece.text).join('');
    if (!squash(source).includes(squash(plain)))
        fail(where, 'the code no longer matches the file. Update the snippet.');
}

checks++;
if (new Set(symbols.map((symbol) => symbol.symbol)).size !== symbols.length) fail('decode symbols', 'duplicate symbol');

// ─── Rust: predictions and broken code ──────────────────────────────────────

const crate = path.join(root, 'learn-rust');
const examples = path.join(crate, 'examples');

const PRELUDE = '#![allow(unused, dead_code, unused_imports)]\nuse std::thread;\nuse std::collections::HashMap;\n';
const ITEM = /^(pub |async )*(fn|struct|enum|static|const|use|impl|trait|mod|type)\b|^#\[/;

/** Snippets on the page leave out `fn main`. Items stay at the top, everything else goes inside main. */
function program(code) {
    if (/\bfn main\s*\(/.test(code)) return PRELUDE + code;
    const items = [];
    const body = [];
    const lines = code.split('\n');
    for (let i = 0; i < lines.length; i++) {
        if (!ITEM.test(lines[i])) {
            body.push(lines[i]);
            continue;
        }
        let depth = 0;
        let j = i;
        for (; j < lines.length; j++) {
            for (const char of lines[j].replace(/\/\/.*$/, '')) depth += char === '{' ? 1 : char === '}' ? -1 : 0;
            if (depth <= 0 && /[};]\s*(\/\/.*)?$/.test(lines[j])) break;
        }
        items.push(...lines.slice(i, j + 1));
        i = j;
    }
    return `${PRELUDE}${items.join('\n')}\n\nfn main() {\n${body.join('\n')}\n}\n`;
}

const cargo = (...rest) =>
    spawnSync('cargo', [...rest, '--manifest-path', path.join(crate, 'Cargo.toml')], {
        cwd: root,
        encoding: 'utf8',
        timeout: 180_000,
    });

const DOESNT_COMPILE = 'It doesn’t compile';

function run(name, code) {
    fs.writeFileSync(path.join(examples, `${name}.rs`), program(code));
    const build = cargo('build', '--quiet', '--example', name, '--message-format=short');
    if (build.status !== 0) return { compiled: false, stderr: build.stderr };
    const result = cargo('run', '--quiet', '--example', name);
    return { compiled: true, stdout: result.stdout.trim(), stderr: result.stderr };
}

if (!args.has('--fast')) {
    fs.mkdirSync(examples, { recursive: true });
    for (const file of fs.readdirSync(examples)) if (file.startsWith('check_')) fs.rmSync(path.join(examples, file));

    const predictions = [
        ...Object.entries(behaviour).flatMap(([lesson, { predict }]) =>
            predict.map((prediction, index) => ({ name: `${lesson}_${index + 1}`, prediction })),
        ),
        ...(rustOnly?.rustOnly ?? []).map((entry) => ({ name: `syntax_${entry.id}`, prediction: entry.check })),
    ];
    for (const { name, prediction } of predictions) {
        {
            checks++;
            const where = `prediction ${name} “${prediction.question}”`;
            const result = run(`check_predict_${name.replaceAll('-', '_')}`, prediction.code);
            const actual = result.compiled ? result.stdout.split('\n').join(', ') : DOESNT_COMPILE;
            const expected = prediction.options[prediction.answer];
            if (actual !== expected) {
                fail(where, `the page says ${JSON.stringify(expected)}, the code gives ${JSON.stringify(actual)}`);
                if (!result.compiled) failures.push(result.stderr.split('\n').slice(0, 8).join('\n'));
            }
        }
    }

    for (const lesson of lessons) {
        checks++;
        const where = `broken code in ${lesson.id}`;
        const code = lesson.broken.error.match(/error\[(E\d{4})\]/)?.[1];
        if (!code) {
            fail(where, 'the error text has no error code like error[E0382]');
            continue;
        }
        const result = run(`check_broken_${lesson.id}`, lesson.broken.code);
        if (result.compiled) fail(where, 'it compiles, but the page says it doesn’t');
        else if (!result.stderr.includes(`error[${code}]`)) {
            const got = [...new Set(result.stderr.match(/error\[E\d{4}\]/g) ?? ['no error code'])].join(', ');
            fail(where, `expected error[${code}], the compiler gave ${got}`);
        }
    }

    for (const file of fs.readdirSync(examples)) if (file.startsWith('check_')) fs.rmSync(path.join(examples, file));
    if (fs.readdirSync(examples).length === 0) fs.rmdirSync(examples);
}

// ─── Documentation links (network, opt-in) ─────────────────────────────────

if (args.has('--links')) {
    const links = new Set([
        ...lessons.map((lesson) => lesson.book.href),
        ...topics.flatMap((topic) => topic.docs.map((doc) => doc.href)),
    ]);
    await Promise.all(
        [...links].map(async (href) => {
            checks++;
            const response = await fetch(href, { method: 'HEAD', redirect: 'follow' }).catch(() => null);
            if (!response?.ok) fail(`link ${href}`, `returned ${response?.status ?? 'no response'}`);
        }),
    );
}

if (failures.length) {
    console.error(failures.join('\n'));
    console.error(`\n${failures.length} problem(s) in ${checks} checks.`);
    process.exit(1);
}
console.log(`Learning content OK (${checks} checks).`);
