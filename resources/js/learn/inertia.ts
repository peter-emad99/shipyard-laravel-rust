import { Cog, Database, FormInput, type LucideIcon, Navigation, Network, ShieldCheck, Wrench } from 'lucide-react';

import type { CodeRef } from './source';

/**
 * Every concept in the Inertia v3 docs, including the ones tucked inside other pages, mapped to
 * where Shipyard uses it. Parts we don't use come with a feature that would use them here, or with
 * the reason we chose not to.
 */
export interface InertiaConcept {
    id: string;
    /** The features of this concept Shipyard uses, short enough for a chip. */
    uses: string[];
    title: string;
    section: SectionId;
    /** The idea: what problem it solves and how it behaves. Not the syntax. */
    idea: string;
    /** How Shipyard uses it. Empty when it doesn't yet. */
    shipyard?: string;
    refs: CodeRef[];
    /** Learning hub topics that explain the same code in more depth. */
    topics: string[];
    /** Parts we don't use: a feature that would use each one, and `reason` when we chose not to build it. */
    unused?: { part: string; idea: string; reason?: string }[];
    /** Parts that only exist for Laravel PHP (Blade, Wayfinder, Ziggy…), so they don't apply here. */
    phpOnly?: string;
    /** Path under https://inertiajs.com/docs/v3/ */
    docs: string;
}

export type Usage = 'used' | 'partly' | 'unused';

export const usageOf = (concept: InertiaConcept): Usage =>
    concept.refs.length === 0 ? 'unused' : concept.unused?.length ? 'partly' : 'used';

/** A layer of Inertia, like the Learning hub's scopes. */
export interface InertiaLayer {
    id: SectionId;
    title: string;
    icon: LucideIcon;
    /** What this layer is for. */
    summary: string;
    /** How a visit moves through it in Shipyard. */
    flow: string[];
    /** Where to start reading. */
    files: string[];
}

export type SectionId = 'how' | 'setup' | 'navigation' | 'forms' | 'data' | 'security' | 'behind';

export const layers: InertiaLayer[] = [
    {
        id: 'how',
        title: 'How Inertia works',
        icon: Network,
        summary:
            'Inertia replaces the API layer: the server picks a page component and its props, and the client draws it. Everything else builds on the page object and on when each prop is computed.',
        flow: [
            'Click a `<Link>`',
            'XHR with `X-Inertia`',
            'Handler renders component + props',
            'JSON page object',
            'Client swaps the component',
        ],
        files: ['src/app.rs', 'src/http/middleware/handle_inertia_requests.rs'],
    },
    {
        id: 'setup',
        title: 'Setup',
        icon: Wrench,
        summary:
            'The two halves that boot Inertia: a root view and middleware on the server; `createInertiaApp`, page resolution and types on the client.',
        flow: [
            'Root view prints the page object',
            'Vite loads `app.tsx` + the page chunk',
            '`createInertiaApp` resolves the page',
            'The default layout wraps it',
        ],
        files: ['resources/views/app.html', 'resources/js/app.tsx', 'resources/js/types/inertia.d.ts'],
    },
    {
        id: 'navigation',
        title: 'Pages and navigation',
        icon: Navigation,
        summary:
            'Moving between pages without full reloads: links, manual and client-side visits, redirects, layouts that stay mounted, head tags, scroll and transitions.',
        flow: [
            '`<Link>` or `router.visit`',
            'Server answers, or redirects with 303',
            'Layout stays mounted',
            'Page, head and scroll update',
        ],
        files: ['resources/js/components/PageLink.tsx', 'resources/js/layouts/AppLayout.tsx', 'src/routes/web.rs'],
    },
    {
        id: 'forms',
        title: 'Forms and requests',
        icon: FormInput,
        summary:
            'Sending data: `<Form>` and `useForm` for visits, `useHttp` for JSON calls that leave the page alone, optimistic updates, uploads and validation errors.',
        flow: ['Form submits', '`Valid<T>` validates', 'Errors back, or flash + 303', 'Page updates or rolls back'],
        files: [
            'resources/js/components/FormParts.tsx',
            'resources/js/pages/Tasks/Show.tsx',
            'src/http/handlers/projects.rs',
        ],
    },
    {
        id: 'data',
        title: 'Props and data loading',
        icon: Database,
        summary:
            'Which data reaches the page and when: shared, flashed, partial, deferred, merged, once, live, polled, prefetched, loaded on scroll, or remembered in history.',
        flow: [
            'Handler declares props',
            'Each prop’s type decides when it runs',
            'Client asks for more (reload, scroll, socket)',
            'Only those props come back',
        ],
        files: [
            'src/http/handlers/projects.rs',
            'src/http/handlers/dashboard.rs',
            'src/http/middleware/handle_inertia_requests.rs',
        ],
    },
    {
        id: 'security',
        title: 'Security',
        icon: ShieldCheck,
        summary:
            'Inertia keeps server-side auth: sessions, policies and CSRF work as usual, and history encryption hides private pages after logout.',
        flow: ['Session guard', 'Policy → `can` props', 'XSRF header on every visit', 'Logout clears history'],
        files: ['src/http/handlers/auth/session.rs', 'src/app.rs'],
    },
    {
        id: 'behind',
        title: 'Behind the scenes',
        icon: Cog,
        summary:
            'What runs around every visit: asset versioning, SSR, error pages, global router events, tests and dev tools.',
        flow: [
            'Version check (409 → reload)',
            'SSR renders the first HTML',
            'Router events fire',
            'Tests assert the page',
        ],
        files: ['resources/js/app.tsx', 'tests/projects.rs'],
    },
];

export const layerById = new Map(layers.map((layer) => [layer.id, layer]));

export type FeatureStatus = 'used' | 'idea' | 'skipped';

/** One row per feature: every chip a concept uses, and every part it doesn't. */
export interface InertiaFeature {
    feature: string;
    concept: InertiaConcept;
    status: FeatureStatus;
    note?: string;
}

export const featuresOf = (concept: InertiaConcept): InertiaFeature[] => [
    ...concept.uses.map((feature) => ({ feature, concept, status: 'used' as const })),
    ...(concept.unused ?? []).map((item) => ({
        feature: item.part,
        concept,
        status: item.reason ? ('skipped' as const) : ('idea' as const),
        note: item.reason ?? item.idea,
    })),
];

export const INERTIA_DOCS = 'https://inertiajs.com/docs/v3';

export const inertiaConcepts: InertiaConcept[] = [
    // ─── How Inertia works ──────────────────────────────────────────────────
    {
        id: 'protocol',
        uses: ['Page object', 'X-Inertia header', '303 after PUT/PATCH/DELETE', '409 asset reload'],
        title: 'The protocol: one app, two kinds of response',
        section: 'how',
        idea: 'The first visit gets a full HTML page with the page object (component name, props, URL, version) embedded in it. After that, every click is an XHR with an `X-Inertia` header and the server answers with just the page object as JSON. The client swaps the component and props, and pushes the URL to history. There is no API layer: the server picks the component, the browser draws it.',
        shipyard:
            '`inertia::middleware(HandleInertiaRequests)` sits in the web middleware group. It speaks the protocol: reads `X-Inertia`, `X-Inertia-Partial-Data`, `X-Inertia-Version`, adds shared props, turns 302 into 303 after PUT/PATCH/DELETE, and answers 409 when assets changed. The root view prints the page object with `{{ inertia }}`.',
        refs: [
            { path: 'src/app.rs', anchor: 'web.append(inertia::middleware(HandleInertiaRequests))', lines: 2 },
            { path: 'resources/views/app.html', anchor: '{{ inertia_head }}', lines: 4 },
        ],
        topics: ['app.bootstrap'],
        docs: 'core-concepts/the-protocol',
    },
    {
        id: 'prop-evaluation',
        uses: ['Lazy props', 'Optional props', 'Deferred props', 'Always props', 'Once props', 'Composed categories'],
        title: 'Prop evaluation: who decides when a prop is computed',
        section: 'how',
        idea: 'Every prop belongs to a category that decides when the server runs it: regular props run on every visit, lazy (closure) props run only when included, optional props only when asked for by name, deferred props in a second request after the page draws, `always` props even on partial reloads that didn’t ask for them, once props only until the client has them. Categories compose: a deferred prop can also merge, a once prop can also be deferred.',
        shipyard:
            'Shipyard uses every category. The project page alone mixes lazy + live (`project`, `tasks`), deferred + live (`stats`), and optional + live (`activity`). Wrapping work in `inertia::lazy(async move || …)` is the habit: a partial reload for `tasks` then skips the other queries. The shared `features` flags are `inertia::always`, so polls and live reloads carry an admin’s flag change too.',
        refs: [
            {
                path: 'src/http/handlers/projects.rs',
                anchor: 'project => inertia::lazy(async move || project)',
                lines: 36,
            },
            { path: 'src/http/middleware/handle_inertia_requests.rs', anchor: 'features => inertia::always(flags),' },
        ],
        topics: ['projects.tasks', 'projects.stats'],
        docs: 'core-concepts/the-protocol#prop-evaluation-model',
    },

    // ─── Setup ──────────────────────────────────────────────────────────────
    {
        id: 'server-setup',
        uses: ['Root view', 'Inertia middleware', 'share', 'error_page', 'configure'],
        title: 'Server setup: middleware and the root view',
        section: 'setup',
        idea: 'The server side needs two things: a root HTML template with a place for the page and the head tags, and a middleware that shares data, sets the asset version and configures the adapter.',
        shipyard:
            '`resources/views/app.html` is the root view. `HandleInertiaRequests` implements `share`, `error_page` and `configure`. The root view also runs a tiny theme script before first paint.',
        refs: [
            {
                path: 'src/http/middleware/handle_inertia_requests.rs',
                anchor: 'impl inertia::Middleware for HandleInertiaRequests',
            },
        ],
        topics: ['layout.shared', 'app.stability'],
        unused: [
            {
                part: 'Root template data (`with_view_data`)',
                idea: 'Pass the signed-in user’s theme into the root view, so `<html class="dark">` comes from the server.',
                reason: 'Guests keep their theme in localStorage, which the server can’t read, so the inline script is needed anyway.',
            },
        ],
        phpOnly:
            'Blade directives (`@inertia`, `@inertiaHead`): here they are the `{{ inertia }}` and `{{ inertia_head }}` template tags.',
        docs: 'installation/server-side-setup',
    },
    {
        id: 'client-setup',
        uses: [
            'createInertiaApp',
            'Vite page resolver',
            'defaults.visitOptions',
            'Prefetch defaults',
            'Live transport',
        ],
        title: 'Client setup: createInertiaApp and global defaults',
        section: 'setup',
        idea: '`createInertiaApp` boots the client: how to find a page component by name, which layout wraps it, progress bar options, and `defaults` that every visit, form and prefetch inherits. Defaults can change at runtime. Inertia v3 ships its own fetch-based HTTP client (Axios is gone), with optional interceptors.',
        shipyard:
            'The `@inertiajs/vite` plugin resolves `resources/js/pages/*` so `app.tsx` passes no `resolve`. It sets `serverHead`, the progress colour, a layout by page name, prefetch defaults (`cacheFor: 30s`, `hoverDelay`), a `visitOptions` default that turns view transitions on for page navigations, and the Echo live transport.',
        refs: [{ path: 'resources/js/app.tsx', anchor: 'void createInertiaApp({' }],
        topics: ['app.bootstrap'],
        unused: [
            {
                part: 'HTTP client interceptors',
                idea: 'Send the viewer’s time zone as a header on every request, so handlers could format dates on the server.',
                reason: 'Times are formatted in the browser (`LocalTime`), so the server never needs the zone.',
            },
            {
                part: 'Content Security Policy nonce',
                idea: 'Pass a nonce so Inertia’s injected progress-bar and error-modal styles pass a strict CSP.',
                reason: 'Shipyard sends no CSP header yet. Add the nonce in the same change that adds one.',
            },
            {
                part: '`config.set(…)` at runtime',
                idea: 'Change a default after boot, such as `prefetch.cacheFor` for slow connections.',
                reason: 'Nothing in Shipyard needs different defaults after the app starts.',
            },
        ],
        docs: 'installation/client-side-setup',
    },
    {
        id: 'pages',
        uses: ['inertia::render', 'Page components'],
        title: 'Pages: a component per screen',
        section: 'setup',
        idea: 'A page is a plain component that receives props from the server. The server names it (`"Projects/Show"`), the client resolves the file. Pages can declare their own layout.',
        shipyard:
            'Every handler returns `inertia::render("Folder/Name", props! { … })`, and the component lives at `resources/js/pages/Folder/Name.tsx`. The root view preloads that page’s chunk on the first visit.',
        refs: [
            {
                path: 'src/http/handlers/projects.rs',
                anchor: 'Ok(inertia::render("Projects/Index", props! { projects, filters }))',
            },
        ],
        topics: ['projects.index'],
        docs: 'the-basics/pages',
    },
    {
        id: 'code-splitting',
        uses: ['Lazy page chunks', 'Preloading the first page'],
        title: 'Code splitting and preloading the first page',
        section: 'setup',
        idea: 'Each page becomes its own JS chunk, loaded on first visit to it, so the initial bundle stays small. The first page can be preloaded with a `<link rel=modulepreload>` so it doesn’t wait for `app.js` to ask for it.',
        shipyard:
            'The Vite plugin lazy-loads pages. The root view passes both `app.tsx` and the current page file to `vite(…)`, so the first page’s chunk is preloaded in the HTML.',
        refs: [{ path: 'resources/views/app.html', anchor: '{{ vite("resources/js/app.tsx"' }],
        topics: ['app.bootstrap'],
        docs: 'advanced/code-splitting',
    },
    {
        id: 'typescript',
        uses: ['sharedPageProps', 'flashDataType', 'layoutProps', 'Generic useHttp'],
        title: 'TypeScript: typing shared props, flash, layout props and forms',
        section: 'setup',
        idea: 'Augmenting `InertiaConfig` types `usePage().props`, `flash`, error values and layout props across the whole app. `useForm<T>`, `useHttp<T, R>` and `<Form>` slot props are generic.',
        shipyard:
            '`types/inertia.d.ts` declares `sharedPageProps`, `flashDataType` and `layoutProps` once, so `usePage().props.auth`, `flash.toast` and `setLayoutProps({ wide })` are checked everywhere. `useHttp<…, Assignable[]>` types the response.',
        refs: [{ path: 'resources/js/types/inertia.d.ts', anchor: "declare module '@inertiajs/core'", lines: 14 }],
        topics: ['layout.shared'],
        docs: 'advanced/typescript',
    },

    // ─── Pages and navigation ───────────────────────────────────────────────
    {
        id: 'responses',
        uses: ['props!', 'Permission props', 'without_ssr'],
        title: 'Responses and props',
        section: 'navigation',
        idea: 'A response is a component name plus props. Props should be exactly what the page shows (never whole models with secrets). The server can also attach headers, flash data, history flags, or skip SSR for one response.',
        shipyard:
            '`props! { … }` builds props; models serialize with `#[serde(skip)]` on secrets like `password` and `api_token`. Permission props like `can` are computed per page. The reports page opts out of SSR with `.without_ssr()`.',
        refs: [
            { path: 'src/http/handlers/tasks.rs', anchor: 'let can = json!({', lines: 5 },
            { path: 'src/http/handlers/reports.rs', anchor: '.without_ssr())' },
        ],
        topics: ['tasks.index'],
        unused: [
            {
                part: 'Maximum response size',
                idea: 'Browser history has a size limit, so very large props (every comment on a busy task) can fail to save.',
                reason: 'Comments are already sent in windows with “Show older”, which keeps the task page small.',
            },
        ],
        phpOnly: '`ProvidesInertiaProperty` interfaces: in Rust any `Serialize` type or `IntoProp` works.',
        docs: 'the-basics/responses',
    },
    {
        id: 'routing',
        uses: ['route.inertia shorthand'],
        title: 'Routing and shorthand routes',
        section: 'navigation',
        idea: 'Routes live on the server, not in the client. A route that only shows a component needs no handler. The URL in the page object can be customized.',
        shipyard:
            '`route.inertia("/about", "About")` renders static pages with no handler; the Learning pages use the same shorthand. URLs in the frontend are plain strings.',
        refs: [{ path: 'src/routes/web.rs', anchor: '.inertia("/learn", "Learn/Index")', lines: 2 }],
        topics: ['public.about'],
        unused: [
            {
                part: 'Customizing the page URL (`resolve_url_using`)',
                idea: 'Behind a proxy that rewrites paths, make page URLs match what the browser sees.',
                reason: 'Shipyard runs without a path-rewriting proxy.',
            },
        ],
        phpOnly: 'Wayfinder and Ziggy (typed route helpers generated from PHP routes) have no Rust equivalent yet.',
        docs: 'the-basics/routing',
    },
    {
        id: 'redirects',
        uses: ['Redirect::back', '303 redirects', 'inertia::location'],
        title: 'Redirects: 303, back, and leaving the app',
        section: 'navigation',
        idea: 'After a PUT/PATCH/DELETE the server must redirect with 303 so the browser follows with GET. `back()` returns to the previous URL. An external URL (another site, a download) needs a 409 + `X-Inertia-Location` so the client does a full `window.location` visit. A URL `#fragment` can be kept through a redirect.',
        shipyard:
            'Handlers return `Redirect::back()` or `Redirect::to(…)` and the middleware upgrades them to 303. `/help` uses `inertia::location(…)` to leave for the Inertia docs.',
        refs: [
            { path: 'src/http/handlers/help.rs', anchor: 'inertia::location("https://inertiajs.com/docs/v3")' },
            { path: 'src/http/handlers/profile.rs', anchor: 'Ok(Redirect::back())' },
        ],
        topics: ['public.about'],
        unused: [
            {
                part: 'Preserving fragments (`inertia::preserve_fragment()`)',
                idea: 'Keep `#comments` when an old link like `/projects/old-slug#tasks` redirects to the new slug.',
                reason: 'No Shipyard redirect needs it yet. It belongs with an old-slug → new-slug redirect.',
            },
        ],
        docs: 'the-basics/redirects',
    },
    {
        id: 'head',
        uses: ['serverHead', 'with_head', '<Head>', 'head-key'],
        title: 'Title and meta tags',
        section: 'navigation',
        idea: '`<Head>` sets the title and meta tags from a page; several `<Head>` instances merge, the deepest wins. With `serverHead`, the server owns the head tags and swaps them on each visit, so SSR and crawlers see the right tags. `head-key` stops duplicate tags.',
        shipyard:
            'Titles, descriptions and Open Graph come from Rust (`with_head`, `.with_head(…)` per route, `head::merge` per request) with `serverHead: true`. `<Head>` is still used on the client: the project page swaps the layout’s `theme-color` through the same `head-key`.',
        refs: [
            { path: 'resources/js/layouts/AppLayout.tsx', anchor: '<Head>', lines: 3 },
            { path: 'src/routes/web.rs', anchor: '.with_head(Head::new().title("Learning hub"))' },
        ],
        topics: ['public.head', 'ui.page-details'],
        unused: [
            {
                part: 'Title callback',
                idea: 'Append “· Shipyard” to every client-side title.',
                reason: 'The server owns titles (`serverHead`), so the client never builds one.',
            },
        ],
        docs: 'the-basics/title-and-meta',
    },
    {
        id: 'links',
        uses: ['<Link>', 'method / as="button"', 'prefetch', 'cacheTags', 'data-loading'],
        title: 'Links',
        section: 'navigation',
        idea: '`<Link>` turns a click into an Inertia visit instead of a full page load. It can send other methods (`method="post" as="button"`), data and headers, replace history instead of pushing, keep state or scroll, reload only some props, and prefetch. v3 adds a `data-loading` attribute while its visit runs.',
        shipyard:
            '`PageLink` wraps `<Link>` with prefetch and cache tags. Log out and resend-verification are `method="post" as="button"`. Sidebar links pulse while their page loads, styled from Inertia’s `data-loading` attribute with no state.',
        refs: [
            { path: 'resources/js/components/PageLink.tsx', anchor: 'return <Link href={href} prefetch' },
            {
                path: 'resources/js/layouts/AppLayout.tsx',
                anchor: '// Inertia sets `data-loading` on the link',
                lines: 2,
            },
            {
                path: 'resources/js/pages/auth/VerifyEmail.tsx',
                anchor: '<Link href="/logout" method="post" as="button"',
                lines: 3,
            },
        ],
        topics: ['layout.nav'],
        unused: [
            {
                part: 'Custom `headers` on a link',
                idea: 'Send `X-Shipyard-From: board` on board links so the task page could offer “Back to board”.',
                reason: 'The browser’s Back button already returns to the board with its state.',
            },
        ],
        docs: 'the-basics/links',
    },
    {
        id: 'manual-visits',
        uses: ['router.get / patch', 'only', 'replace', 'showProgress', 'onStart / onFinish', 'Interrupted visits'],
        title: 'Manual visits',
        section: 'navigation',
        idea: '`router.visit/get/post/patch/delete` do from code what a link does from a click, with the same options plus callbacks (`onStart`, `onSuccess`, `onFinish`…). A newer visit cancels the previous one. v3.10 adds `router.query()`: a safe, repeatable request whose filters go in the body instead of the URL.',
        shipyard:
            'Search runs `router.get` with `only`, `replace` and `showProgress: false`, and uses `onStart`/`onFinish` (with `visit.interrupted`) for its spinner. The board drags with `router.patch`.',
        refs: [{ path: 'resources/js/pages/Search/Index.tsx', anchor: "'/search',", lines: 14 }],
        topics: ['search.index', 'ui.http'],
        unused: [
            {
                part: '`router.query()` (QUERY method)',
                idea: 'A reports filter with many projects, people and date ranges is too long for a query string.',
                reason: 'The laravel-rust 0.1.4 router has no QUERY method, and Shipyard’s filters fit in a URL.',
            },
            {
                part: 'Cancel tokens (`onCancelToken`)',
                idea: 'Give the export menu a “Stop” button that cancels the request it started.',
                reason: 'The export runs as a queued job: cancelling the request wouldn’t stop the job.',
            },
        ],
        docs: 'the-basics/manual-visits',
    },
    {
        id: 'client-side-visits',
        uses: ['router.push', 'router.replace', 'appendToProp', 'replaceProp'],
        title: 'Client-side visits and prop helpers',
        section: 'navigation',
        idea: '`router.push` and `router.replace` change the URL and props without asking the server, and Back restores them. `router.replaceProp`, `appendToProp` and `prependToProp` edit one prop in place.',
        shipyard:
            'The project task filter uses `router.push`: every task is already loaded, so filtering needs no request, but the URL and Back button still work. Live comments use `appendToProp`/`replaceProp`. The Learning hub picks scopes with `router.replace`.',
        refs: [
            { path: 'resources/js/pages/Projects/Show.tsx', anchor: 'router.push({', lines: 6 },
            {
                path: 'resources/js/pages/Tasks/Show.tsx',
                anchor: "router.appendToProp('comments', comment);",
                lines: 2,
            },
        ],
        topics: ['tasks.comments'],
        docs: 'the-basics/manual-visits#client-side-visits',
    },
    {
        id: 'instant-visits',
        uses: ['component + pageProps'],
        title: 'Instant visits',
        section: 'navigation',
        idea: 'A link that already knows enough can draw the next page at once from props it builds itself, while the real request runs. When the server answers, its props replace the guesses.',
        shipyard:
            '`TaskLink` opens the task page instantly from the row you clicked (`component` + `pageProps`), then the server fills in comments, activity and permissions.',
        refs: [{ path: 'resources/js/components/tasks/TaskLink.tsx', anchor: 'component="Tasks/Show"', lines: 10 }],
        topics: ['ui.instant'],
        docs: 'the-basics/instant-visits',
    },
    {
        id: 'layouts',
        uses: ['Default layout by name', 'Persistent layouts', 'Layout callback props', 'setLayoutProps'],
        title: 'Persistent layouts and layout props',
        section: 'navigation',
        idea: 'A layout set outside the page component stays mounted between visits: the sidebar keeps its state, audio keeps playing. Layouts can nest and be chosen by page name. Layout props let a page pass values up to its layout, either from a `layout` callback or at run time with `setLayoutProps`, which resets on the next page.',
        shipyard:
            '`createInertiaApp({ layout })` picks `AppLayout` or `GuestLayout` by page name, so the sidebar and presence socket survive every visit. Pages inside a project return `{ project: slug }` from `layout` so the sidebar marks it. The Kanban board calls `setLayoutProps({ wide: true })` to take the full width.',
        refs: [
            { path: 'resources/js/app.tsx', anchor: 'layout: (name) => {', lines: 5 },
            { path: 'resources/js/pages/Projects/Show.tsx', anchor: 'Show.layout =' },
            { path: 'resources/js/pages/Projects/Show.tsx', anchor: 'useEffect(() => setLayoutProps(', nth: 1 },
        ],
        topics: ['layout.shared', 'ui.page-details'],
        unused: [
            {
                part: 'Nested layouts',
                idea: 'A `ProfileLayout` with its own tab nav inside `AppLayout` for profile, security and API tokens.',
                reason: 'Profile is one page with sections, so there is nothing to nest yet.',
            },
        ],
        docs: 'the-basics/layouts',
    },
    {
        id: 'view-transitions',
        uses: ['viewTransition', 'Global visitOptions'],
        title: 'View transitions',
        section: 'navigation',
        idea: 'Visits can animate with the browser’s View Transitions API. It can be set per link, per visit or globally, with callbacks around the transition.',
        shipyard:
            'A `visitOptions` default turns it on for real page navigations only, and CSS names `<main>` as the animated area.',
        refs: [{ path: 'resources/js/app.tsx', anchor: 'visitOptions: (_href, options) => ({', lines: 4 }],
        topics: ['app.transitions'],
        docs: 'the-basics/view-transitions',
    },
    {
        id: 'scroll',
        uses: ['preserveScroll', 'scroll-region'],
        title: 'Scroll management',
        section: 'navigation',
        idea: 'Inertia resets scroll to the top on a new page and restores it on Back. `preserveScroll` keeps it. Elements marked `scroll-region` get their own scroll remembered. Text fragments (`#:~:text=`) are honoured.',
        shipyard:
            '`preserveScroll` on every in-place update. The project activity feed is a `scroll-region`, so Back returns to the same spot inside it.',
        refs: [{ path: 'resources/js/pages/Projects/Show.tsx', anchor: '<div scroll-region=""' }],
        topics: ['ui.page-details'],
        unused: [
            {
                part: 'Text fragments',
                idea: 'A “Copy link to this comment” that builds `/tasks/42#:~:text=…` so the browser highlights the quoted words.',
                reason: 'Inertia already follows such links. Using them only needs a copy button, not Inertia code.',
            },
        ],
        docs: 'advanced/scroll-management',
    },
    {
        id: 'progress',
        uses: ['Progress colour', 'showProgress: false'],
        title: 'Progress indicators',
        section: 'navigation',
        idea: 'A top bar appears after a short delay on slow visits. It can be styled, replaced with your own using events, or hidden per visit. Async visits hide it by default.',
        shipyard:
            'Violet bar set in `createInertiaApp`. Search hides it (`showProgress: false`) and shows its own spinner.',
        refs: [{ path: 'resources/js/app.tsx', anchor: 'progress: {', lines: 3 }],
        topics: ['app.bootstrap'],
        unused: [
            {
                part: 'Programmatic progress (`progress.start/finish`)',
                idea: 'Drive the top bar during the project export.',
                reason: 'The export already streams its own percentage, which says more than a bar.',
            },
        ],
        docs: 'advanced/progress-indicators',
    },

    // ─── Forms and requests ─────────────────────────────────────────────────
    {
        id: 'form-component',
        uses: [
            '<Form>',
            'transform',
            'resetOnSuccess',
            'errorBag',
            'useFormContext',
            'disableWhileProcessing',
            'cancelOnUnmount',
            'Upload cancel',
        ],
        title: 'The <Form> component',
        section: 'forms',
        idea: 'A `<Form>` sends its inputs like a normal HTML form, but as an Inertia visit, and hands errors, `processing`, `progress`, `isDirty` and more to its children. It can transform data, reset on success or error, set new defaults, be cancelled, and is reachable by ref or by `useFormContext` from deep children. Dotted names (`user.name`, `tags[]`) nest data.',
        shipyard:
            'Login, register, passwords, invites and uploads use `<Form>`. `transform` turns checkbox strings into booleans. `SubmitButton` and `UploadProgress` read the form through `useFormContext`, and the upload can be cancelled.',
        refs: [
            { path: 'resources/js/pages/auth/Login.tsx', anchor: '<Form', lines: 6 },
            { path: 'resources/js/components/FormParts.tsx', anchor: 'export function SubmitButton' },
        ],
        topics: ['auth.login', 'ui.form-parts'],
        unused: [
            {
                part: 'Dotted key notation',
                idea: 'Post `items[0].title`, `items[1].title` from plain inputs instead of building JSON by hand.',
                reason: 'The checklist adds one item per request, so no form posts a list of fields.',
            },
        ],
        docs: 'the-basics/forms#form-component',
    },
    {
        id: 'use-form',
        uses: ['useForm', 'Remember key', 'isDirty', 'setDefaults', 'reset', 'transform', 'recentlySuccessful'],
        title: 'The form helper (useForm)',
        section: 'forms',
        idea: 'For forms driven by state: `useForm` holds the data, errors and flags, tracks which fields changed, sets defaults, resets, and can remember itself in history so Back restores a half-filled form.',
        shipyard:
            'The task editor is `useForm(`task-${id}`, …)`: remembered in history, with `isDirty` to enable Save, `setDefaults` after saving and when a teammate’s live change arrives, and `transform` to shape the payload. Project edit uses the same helper.',
        refs: [
            { path: 'resources/js/pages/Tasks/Show.tsx', anchor: 'const form = useForm(`task-${task.id}`', lines: 9 },
        ],
        topics: ['tasks.edit', 'projects.edit'],
        docs: 'the-basics/forms#form-helper',
    },
    {
        id: 'precognition',
        uses: [],
        title: 'Precognition: live validation before submit',
        section: 'forms',
        idea: 'The form asks the server to run only the validation rules for the fields touched so far, without running the handler. Errors appear as you type, using the exact server rules.',
        refs: [],
        topics: [],
        unused: [
            {
                part: 'Precognition requests',
                idea: 'Check “email already taken” and password rules on the register form as you type.',
                reason: 'laravel-rust 0.1.4 has no Precognition support. Today the closest is a `useHttp` call to a small validation endpoint.',
            },
        ],
        docs: 'the-basics/forms#precognition',
    },
    {
        id: 'use-http',
        uses: ['useHttp', 'cancel'],
        title: 'HTTP requests without a visit (useHttp)',
        section: 'forms',
        idea: '`useHttp` is `useForm` for requests that should not change the page: it calls a JSON endpoint and keeps the response, errors, processing state and cancellation, but leaves the URL and props alone.',
        shipyard:
            'The new-task dialog loads assignable people with `useHttp` when you pick a project, and cancels the call if you switch project.',
        refs: [
            {
                path: 'resources/js/components/tasks/NewTaskInProjectDialog.tsx',
                anchor: 'const people = useHttp<',
                lines: 6,
            },
        ],
        topics: ['ui.http'],
        docs: 'the-basics/http-requests',
    },
    {
        id: 'optimistic',
        uses: ['Router visits', 'useForm', 'Automatic rollback'],
        title: 'Optimistic updates',
        section: 'forms',
        idea: 'Show the result before the server answers by passing a function that returns the props you expect. If the request fails, Inertia rolls back. Concurrent updates stack correctly. Works on router visits, `<Form>`, `useForm` and `useHttp`.',
        shipyard:
            'Task status, the board, comments, likes, checklist, members, feature flags and the Learning-mode toggle all update optimistically.',
        refs: [{ path: 'resources/js/learn/LearningContext.tsx', anchor: 'router.patch(', lines: 12 }],
        topics: ['ui.optimistic', 'layout.learning'],
        docs: 'the-basics/optimistic-updates',
    },
    {
        id: 'file-uploads',
        uses: ['Multipart conversion', 'Upload progress', 'Cancel upload', 'Async upload'],
        title: 'File uploads',
        section: 'forms',
        idea: 'When data contains a `File`, Inertia sends `multipart/form-data` automatically and reports upload progress. Browsers can’t send multipart with PUT/PATCH, so those are sent as POST with `_method`.',
        shipyard:
            'Task attachments upload with a progress bar and a Cancel button, in an async visit so you can keep browsing.',
        refs: [{ path: 'resources/js/components/FormParts.tsx', anchor: 'export function UploadProgress' }],
        topics: ['tasks.attachments', 'tasks.upload-rule'],
        unused: [
            {
                part: 'Uploads with PATCH (method spoofing)',
                idea: 'Send the avatar upload as `PATCH /profile`; Inertia would turn it into a POST with `_method`.',
                reason: 'The profile form (with its avatar) posts to `POST /profile` on purpose, so no upload needs spoofing.',
            },
        ],
        docs: 'the-basics/file-uploads',
    },
    {
        id: 'validation',
        uses: ['Server errors', 'Error bags', 'Repopulated input'],
        title: 'Validation errors and error bags',
        section: 'forms',
        idea: 'The server validates, then redirects back with errors in the session. The client gets them as `errors` on the same page, keeps the typed input, and shows them. Error bags keep two forms on one page from showing each other’s errors.',
        shipyard:
            '`Valid<T>` validates and redirects back with errors. The profile page has one bag per form (`profile`, `password`, `sessions`, `delete`); tasks use `comment`, `review`, `attachment`.',
        refs: [{ path: 'resources/js/pages/Profile/Edit.tsx', anchor: 'errorBag="password"', lines: 3 }],
        topics: ['profile.update', 'projects.create'],
        unused: [
            {
                part: 'Multiple errors per field (`all_errors`)',
                idea: 'Show every password rule that failed instead of only the first.',
                reason: 'It turns every error into a list across all forms. Shipyard’s rules rarely fail more than one at a time.',
            },
        ],
        docs: 'the-basics/validation',
    },

    // ─── Props and data loading ─────────────────────────────────────────────
    {
        id: 'shared-data',
        uses: ['auth', 'features (always)', 'Lazy shared props', 'Live shared prop'],
        title: 'Shared data',
        section: 'data',
        idea: 'Props added to every response by the middleware: the signed-in user, flags, counts. Keep them small, and make the expensive ones lazy so partial reloads skip them.',
        shipyard: '`auth`, `features` (always), `name`, `status`, plus lazy `unread` (live) and `recent_projects`.',
        refs: [{ path: 'src/http/middleware/handle_inertia_requests.rs', anchor: 'async fn share' }],
        topics: ['layout.shared'],
        unused: [
            {
                part: 'Shared once props',
                idea: 'Share slow-changing lists (plans, countries) once per session instead of on every visit.',
                reason: 'Shipyard’s lists (statuses, colours) are constants in the frontend, so there is nothing to share.',
            },
        ],
        docs: 'data-props/shared-data',
    },
    {
        id: 'flash',
        uses: ['inertia::flash', "router.on('flash')", 'router.flash', 'Typed flash'],
        title: 'Flash data',
        section: 'data',
        idea: 'One-time values for the next page only, like a toast. They live in `page.flash`, not in props, so they don’t come back on Back or reload. They can be read with `usePage().flash`, an `onFlash` callback, a global `flash` event, or set on the client with `router.flash`.',
        shipyard:
            'Handlers call `inertia::flash("toast", …)` before redirecting. The layout listens to the global `flash` event, which fires once per response, so a toast never shows twice. The new-task dialog flashes from the client with `router.flash` after a `useHttp` save.',
        refs: [
            { path: 'src/http/handlers/projects.rs', anchor: 'inertia::flash("toast", format!("Project', lines: 3 },
            { path: 'resources/js/layouts/AppLayout.tsx', anchor: "router.on('flash'" },
        ],
        topics: ['layout.flash'],
        docs: 'data-props/flash-data',
    },
    {
        id: 'partial-reloads',
        uses: ['only', 'reset', 'Lazy evaluation'],
        title: 'Partial reloads',
        section: 'data',
        idea: 'Ask the same page again for only some props (`only`) or all but some (`except`). Lazy props that weren’t asked for are never computed. `reset` drops the merged value of a prop before reloading it.',
        shipyard:
            'Polls, live props, search, filters and most mutations reload only what changed (`only: ["tasks"]`, `["pulse"]`, `["members"]`). Comments use `reset`.',
        refs: [{ path: 'resources/js/pages/Dashboard.tsx', anchor: "usePoll(5000, { only: ['pulse'] })" }],
        topics: ['dashboard.pulse', 'projects.tasks'],
        unused: [
            {
                part: '`except`',
                idea: 'Reload everything but one heavy prop.',
                reason: 'Each reload names the few props it needs. `only` stays correct when new props are added; `except` would quietly fetch them.',
            },
        ],
        docs: 'data-props/partial-reloads',
    },
    {
        id: 'deferred',
        uses: ['inertia::defer', 'Groups', '<Deferred>', 'rescue', 'Deferred + live'],
        title: 'Deferred props',
        section: 'data',
        idea: 'The page draws first, then Inertia fetches slow props in a follow-up request. Groups fetch together in parallel requests. `<Deferred>` shows a fallback, `reloading` while it refreshes, and a rescued prop that fails doesn’t break the page.',
        shipyard:
            'Reports defers six queries in two groups (`charts`, `lists`). The dashboard feed and insights are deferred; insights is `.rescue()`d. Project stats are deferred and live.',
        refs: [
            { path: 'src/http/handlers/reports.rs', anchor: 'throughput => inertia::defer(', lines: 6 },
            { path: 'src/http/handlers/dashboard.rs', anchor: '.rescue(),' },
        ],
        topics: ['dashboard.activity', 'dashboard.insights', 'reports.throughput'],
        docs: 'data-props/deferred-props',
    },
    {
        id: 'merging',
        uses: ['merge', 'prepend', 'match_on', 'reset'],
        title: 'Merging props',
        section: 'data',
        idea: 'A merge prop is added to what the client already has instead of replacing it: append, prepend, or deep-merge, matching items by a key so updates don’t duplicate rows. `reset` starts over.',
        shipyard:
            'Task comments merge, prepend older pages (“Show older”), and `match_on("id")` so a reloaded comment replaces itself.',
        refs: [
            {
                path: 'src/http/handlers/tasks.rs',
                anchor: 'comments => inertia::lazy(async move || comments_before',
                lines: 4,
            },
        ],
        topics: ['tasks.comments'],
        unused: [
            {
                part: 'Deep merge',
                idea: 'Build one nested object (`{ by_project: { [id]: stats } }`) from several responses.',
                reason: 'Report panels are separate deferred props, so nothing is assembled in pieces.',
            },
        ],
        docs: 'data-props/merging-props',
    },
    {
        id: 'once',
        uses: ['inertia::once', 'until (expiry)'],
        title: 'Once props',
        section: 'data',
        idea: 'A prop the client keeps after the first time. Later visits to any page that declares it skip computing it, until it expires or is forced fresh. Good for slow-changing data like plans, countries, tips.',
        shipyard: 'Dashboard tips are `inertia::once(…).until(1.days())`.',
        refs: [{ path: 'src/http/handlers/dashboard.rs', anchor: 'tips => inertia::once(' }],
        topics: ['dashboard.tips'],
        unused: [
            {
                part: '`fresh` / refreshing from the client',
                idea: 'A “New tips” button that reloads the once prop with `router.reload({ only: ["tips"] })`.',
                reason: 'The tips are a fixed list, so a refresh would show the same four.',
            },
        ],
        docs: 'data-props/once-props',
    },
    {
        id: 'live',
        uses: [
            'Live props',
            'on_channel',
            'throttle',
            'Broadcast values',
            'to_others',
            "router.on('live')",
            'useProp loading',
        ],
        title: 'Live props',
        section: 'data',
        idea: 'A prop tied to a broadcast channel. When an event arrives, the client partially reloads just that prop (throttled), or uses the value broadcast with the event without a request. Your own connection can be skipped, and a `live` event fires before each refresh.',
        shipyard:
            'Tasks, members, stats, activity, likes and the bell count are live over Reverb. Task updates are throttled to one reload per second. `stats` and the bell’s `unread` arrive inside the broadcast, with no reload. Listeners `.to_others()` so you don’t refresh your own change. The project page listens to `live` to highlight the task row a teammate just changed.',
        refs: [
            { path: 'src/http/handlers/projects.rs', anchor: '.throttle(1.seconds()),', lines: 1 },
            { path: 'src/events/mod.rs', anchor: 'impl Broadcast for InboxUpdated', lines: 9 },
            { path: 'resources/js/pages/Projects/Show.tsx', anchor: 'function useTeammateChange()' },
            { path: 'resources/js/app.tsx', anchor: '...(realtime ? { live: echo() } : {}),' },
        ],
        topics: ['layout.unread', 'projects.tasks', 'events.client'],
        phpOnly: 'Pusher and Action Cable transports: Shipyard uses Echo + Reverb.',
        docs: 'data-props/live-props',
    },
    {
        id: 'polling',
        uses: ['usePoll', 'only'],
        title: 'Polling',
        section: 'data',
        idea: '`usePoll` reloads on an interval and stops when the component unmounts. It slows down in background tabs unless `keepAlive`, and can skip a tick while a request is still running.',
        shipyard: 'The dashboard pulse reloads `only: ["pulse"]` every 5 s.',
        refs: [{ path: 'resources/js/pages/Dashboard.tsx', anchor: "usePoll(5000, { only: ['pulse'] })" }],
        topics: ['dashboard.pulse'],
        docs: 'data-props/polling',
    },
    {
        id: 'prefetching',
        uses: ['Hover prefetch', 'cacheFor', 'Cache tags', 'invalidateCacheTags', 'flushAll', 'usePrefetch'],
        title: 'Prefetching and cache tags',
        section: 'data',
        idea: 'Fetch a page before it’s clicked (on hover, mount or mousedown) and keep it for a while. Stale-while-revalidate shows the cached page and refreshes in the background. Tags let a mutation clear only the pages it affects.',
        shipyard:
            '`PageLink` prefetches with tags per area; task mutations invalidate the `work` tag; any other mutation flushes everything. Reports offers a refresh when it was opened from cache.',
        refs: [
            { path: 'resources/js/app.tsx', anchor: "router.on('finish'", lines: 3 },
            { path: 'resources/js/pages/Reports/Index.tsx', anchor: 'function Refresh()' },
        ],
        topics: ['layout.nav'],
        unused: [
            {
                part: '`router.prefetch` (programmatic)',
                idea: 'Prefetch the next task when you open one from a list, so a “Next task” button is instant.',
                reason: 'Shipyard has no “Next task” button; task links already open at once as instant visits.',
            },
        ],
        docs: 'data-props/prefetching',
    },
    {
        id: 'when-visible',
        uses: ['<WhenVisible>', 'buffer', 'inertia::optional'],
        title: 'Load when visible',
        section: 'data',
        idea: '`<WhenVisible>` loads an optional prop when its placeholder scrolls near the viewport (`buffer`), once or every time (`always`).',
        shipyard: 'The project activity feed is optional and loads 300 px before it scrolls into view.',
        refs: [
            { path: 'resources/js/pages/Projects/Show.tsx', anchor: '<WhenVisible data="activity"' },
            { path: 'src/http/handlers/projects.rs', anchor: 'activity => inertia::optional(' },
        ],
        topics: ['projects.activity'],
        docs: 'data-props/load-when-visible',
    },
    {
        id: 'infinite-scroll',
        uses: ['scroll_with', '<InfiniteScroll>', 'buffer', 'loading slot'],
        title: 'Infinite scroll',
        section: 'data',
        idea: 'A paginated scroll prop plus `<InfiniteScroll>` loads the next page as you near the end, merges it, and can keep the page number in the URL. It also supports reverse mode (chat), manual “Load more”, custom slots and scroll containers.',
        shipyard: 'The notifications inbox uses `inertia::scroll_with` and `<InfiniteScroll>`.',
        refs: [
            { path: 'src/http/handlers/notifications.rs', anchor: 'items => inertia::scroll_with(' },
            { path: 'resources/js/pages/Notifications/Index.tsx', anchor: '<InfiniteScroll', lines: 7 },
        ],
        topics: ['inbox.scroll'],
        unused: [
            {
                part: 'Reverse mode',
                idea: 'Load older task comments as you scroll up, like a chat.',
                reason: 'Comments already page with a prepend merge prop and “Show older”, which also works with live comments.',
            },
            {
                part: 'Manual mode',
                idea: 'A “Load more” button after a few automatic pages.',
                reason: 'A notification feed has no natural place to stop, so automatic loading (15 at a time) fits.',
            },
        ],
        docs: 'data-props/infinite-scroll',
    },
    {
        id: 'remember',
        uses: ['useRemember', 'Remembered forms'],
        title: 'Remembering state',
        section: 'data',
        idea: 'Local component state saved into the history entry, so Back brings back what you typed or toggled. Keys keep two components apart.',
        shipyard: 'The project search and global search boxes use `useRemember`; the task editor remembers its form.',
        refs: [{ path: 'resources/js/pages/Projects/Index.tsx', anchor: 'useRemember(filters.search' }],
        topics: ['projects.index'],
        unused: [
            {
                part: '`router.remember` / `router.restore`',
                idea: 'Remember state that lives outside React, such as collapsed board columns.',
                reason: 'All remembered state in Shipyard lives in components, where `useRemember` fits.',
            },
        ],
        docs: 'data-props/remembering-state',
    },

    // ─── Security ───────────────────────────────────────────────────────────
    {
        id: 'auth',
        uses: ['Shared auth', 'can props', 'Policies'],
        title: 'Authentication and authorization',
        section: 'security',
        idea: 'Inertia has no auth of its own: the server keeps using sessions and policies. The client learns who you are from shared props, and what you may do from permission props the server computes.',
        shipyard:
            'The session guard, policies, and `can` props per page (`can.update`, `can.delete`) drive what buttons show.',
        refs: [{ path: 'src/http/handlers/projects.rs', anchor: 'let can = json!({', lines: 5 }],
        topics: ['projects.policy', 'auth.login'],
        docs: 'security/authorization',
    },
    {
        id: 'csrf',
        uses: ['XSRF cookie', '419 → redirect back'],
        title: 'CSRF protection and expired pages',
        section: 'security',
        idea: 'Inertia reads the `XSRF-TOKEN` cookie and sends it back as a header, so forms need no hidden token. A 419 means the session expired: better to redirect back with a notice than show an error modal.',
        shipyard: 'A responder turns a 419 on an Inertia request into a 303 back with “The page expired”.',
        refs: [{ path: 'src/app.rs', anchor: 'if response.status() == 419', lines: 6 }],
        topics: ['app.bootstrap'],
        docs: 'security/csrf-protection',
    },
    {
        id: 'history-encryption',
        uses: ['encrypt_history', 'clear_history'],
        title: 'History encryption',
        section: 'security',
        idea: 'Page props are kept in browser history. Encrypting them means that after logout, Back can’t show private pages: clearing history drops the key.',
        shipyard: 'Encryption is on for every page; logging out calls `clear_history`.',
        refs: [
            { path: 'src/http/middleware/handle_inertia_requests.rs', anchor: 'config.encrypt_history(true)' },
            { path: 'src/http/handlers/auth/session.rs', anchor: 'inertia.clear_history();' },
        ],
        topics: ['auth.login'],
        docs: 'security/history-encryption',
    },

    // ─── Behind the scenes ──────────────────────────────────────────────────
    {
        id: 'asset-versioning',
        uses: ['Manifest hash version'],
        title: 'Asset versioning',
        section: 'behind',
        idea: 'Each response carries an asset version. After a deploy, a visit with an old version gets a 409 and the client does a full reload to pick up new JS.',
        shipyard:
            'Laravel hashes the Vite manifest by default, so Shipyard needs no code: a deploy reloads open tabs on their next visit.',
        refs: [{ path: 'resources/views/app.html', anchor: '{{ vite("resources/js/app.tsx"' }],
        topics: ['app.bootstrap'],
        docs: 'advanced/asset-versioning',
    },
    {
        id: 'ssr',
        uses: ['INERTIA_SSR', '<WhenMounted>', 'without_ssr'],
        title: 'Server-side rendering',
        section: 'behind',
        idea: 'A Node process renders the first page to HTML; React then hydrates it. Browser-only code goes in `<WhenMounted>`. SSR can be turned off per route or per response, and falls back to client rendering if the server is down.',
        shipyard:
            '`INERTIA_SSR=true`; `LocalTime` and presence use `<WhenMounted>`. Reports skips SSR with `.without_ssr()`: it is signed-in only and every panel is deferred, so SSR would only render skeletons.',
        refs: [
            { path: '.env.example', anchor: 'INERTIA_SSR=true' },
            { path: 'resources/js/components/Viewers.tsx', anchor: '<WhenMounted fallback=', lines: 3 },
            { path: 'src/http/handlers/reports.rs', anchor: '// Signed-in, never indexed', lines: 2 },
        ],
        topics: ['app.ssr'],
        docs: 'advanced/server-side-rendering',
    },
    {
        id: 'error-handling',
        uses: ['Error page', 'Custom error pages'],
        title: 'Error handling',
        section: 'behind',
        idea: 'In development a server error shows in a modal. In production you render an Inertia error page for 403/404/500/503 so it keeps the app’s look.',
        shipyard:
            '`error_page()` returns `"Error"`, so errors render `pages/Error.tsx`. Project-archived and rate-limit errors have their own pages.',
        refs: [{ path: 'src/http/middleware/handle_inertia_requests.rs', anchor: 'fn error_page(&self)', lines: 3 }],
        topics: ['app.bootstrap'],
        docs: 'advanced/error-handling',
    },
    {
        id: 'events',
        uses: ['before', 'navigate', 'finish', 'networkError', 'httpException', 'flash', 'live'],
        title: 'Global router events',
        section: 'behind',
        idea: 'Every visit fires events: `before` (cancellable), `start`, `progress`, `success`, `error`, `flash`, `httpException`, `networkError`, `finish`, `navigate`, `prefetching`, `prefetched`, `live`. Listeners return a remover, and `before` can cancel a visit by returning `false`.',
        shipyard:
            '`before` asks before leaving a task with unsaved edits. `navigate` moves focus to the content when a visit lands on a new page, for screen readers. `finish` flushes the prefetch cache after untagged mutations. `networkError` and (in production) `httpException` show toasts instead of throwing or opening the error modal. `flash` and `live` are used for toasts and row highlights.',
        refs: [
            { path: 'resources/js/pages/Tasks/Show.tsx', anchor: "return router.on('before'", lines: 4 },
            { path: 'resources/js/app.tsx', anchor: "router.on('navigate'", lines: 7 },
            { path: 'resources/js/app.tsx', anchor: "router.on('httpException'", lines: 4 },
            { path: 'resources/js/app.tsx', anchor: "router.on('networkError'", lines: 4 },
        ],
        topics: ['ui.http'],
        docs: 'advanced/events',
    },
    {
        id: 'testing',
        uses: ['assert_inertia', 'deferred', 'reload_only', 'flash', 'follow_redirects'],
        title: 'Testing pages',
        section: 'behind',
        idea: 'Endpoint tests check the component and props an Inertia response would send, including partial reloads, deferred groups and flash. Unit and end-to-end tests cover the client.',
        shipyard:
            'Feature tests call `assert_inertia()` and check the component, props and deferred groups. A test reloads the project page with `reload_only(["tasks"])`, another follows the redirect after creating a project and checks the flashed toast.',
        refs: [
            { path: 'tests/projects.rs', anchor: '.deferred("feed", &["activity"])', lines: 2 },
            { path: 'tests/projects.rs', anchor: 'page.reload_only(&["tasks"])', lines: 6 },
            { path: 'tests/projects.rs', anchor: '.flash("toast", "Project “Rocket” created.");' },
        ],
        topics: ['data.tests'],
        docs: 'advanced/testing',
    },
    {
        id: 'big-integers',
        uses: [],
        title: 'Big integers',
        section: 'behind',
        idea: 'JSON numbers above 2^53 lose precision in JavaScript. With big integers on, the server sends them so the client can read them as `BigInt`.',
        refs: [],
        topics: [],
        unused: [
            {
                part: '`preserve_big_integers`',
                idea: 'Turn it on for Snowflake-style ids or byte totals on a storage usage page.',
                reason: 'Shipyard’s ids are small auto-increment numbers, far below 2^53.',
            },
        ],
        docs: 'advanced/big-integers',
    },
    {
        id: 'devtools',
        uses: [],
        title: 'DevTools',
        section: 'behind',
        idea: 'A browser extension that records every visit: props returned, which were deferred or merged, headers, timing, and client events.',
        refs: [],
        topics: [],
        unused: [
            {
                part: 'Inertia DevTools extension',
                idea: 'Install it and watch the project page: the first visit, the deferred `stats` request, then live reloads of `tasks`.',
                reason: 'There is nothing to add to the app. Upstream it also needs server adapter support, which the Rust adapter doesn’t have yet.',
            },
        ],
        docs: 'advanced/devtools',
    },
];
