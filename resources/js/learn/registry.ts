import type { CodeRef } from './source';

export interface DocLink {
    label: string;
    href: string;
}

export interface Topic {
    id: string;
    title: string;
    /** Which screen the topic lives on, used to group the Learning hub. */
    area: string;
    /** A link to see it running. */
    page?: string;
    summary: string;
    laravel: string[];
    inertia: string[];
    docs: DocLink[];
    refs: CodeRef[];
}

const RUST_DOCS = 'https://laravel.com/rust/docs';
const INERTIA_DOCS = 'https://inertiajs.com/docs/v3';

const rust = (page: string, anchor?: string, label?: string): DocLink => ({
    label: label ?? `${page}.md${anchor ? `#${anchor}` : ''}`,
    href: `${RUST_DOCS}/${page}${anchor ? `#${anchor}` : ''}`,
});
const inertia = (path: string, label: string): DocLink => ({
    label: `Inertia: ${label}`,
    href: `${INERTIA_DOCS}/${path}`,
});

export const topics: Topic[] = [
    // ─── App shell ───────────────────────────────────────────────────────────
    {
        id: 'app.bootstrap',
        title: 'Booting the application',
        area: 'App shell',
        summary:
            '`Application::configure()` is the single place where migrations, auth guards, routes, middleware, head defaults, and error rendering are wired together. On the client, `createInertiaApp` resolves page components, applies a default layout, and plugs Echo into live props.',
        laravel: ['Application builder', 'Service container', 'Middleware groups', 'Error handling'],
        inertia: ['createInertiaApp', 'Default layouts', 'Live transport (echo)', 'Progress bar'],
        docs: [rust('lifecycle'), rust('structure'), inertia('installation/client-side-setup', 'client-side setup')],
        refs: [
            { path: 'src/app.rs', anchor: 'pub fn configure()', note: 'Everything the app needs is registered here.' },
            {
                path: 'resources/js/app.tsx',
                anchor: 'void createInertiaApp({',
                note: 'The Inertia client entry point.',
            },
        ],
    },
    {
        id: 'app.ssr',
        title: 'Server-side rendering and <WhenMounted>',
        area: 'App shell',
        summary:
            "With `INERTIA_SSR=true`, the first request for any page comes back as finished HTML, rendered by `node bootstrap/ssr/app.js` (or by Vite while `npm run dev` runs). React then *hydrates* that HTML: it attaches to the existing markup instead of drawing the page again. Hydration fails if the browser renders different markup from the server, so anything only the browser knows (the WebSocket presence list, the viewer's time zone, `window.location`) goes inside `<WhenMounted>`. On the server and during hydration it shows the `fallback`, then swaps in the browser-only content once the page is mounted. If the SSR server is down, Laravel falls back to rendering in the browser.",
        laravel: ['INERTIA_SSR', 'SSR fallback'],
        inertia: ['Server-side rendering', 'Hydration', '<WhenMounted>'],
        docs: [
            rust('inertia', 'server-side-rendering'),
            inertia('advanced/server-side-rendering', 'server-side rendering'),
        ],
        refs: [
            { path: '.env.example', anchor: 'INERTIA_SSR=true', note: 'One switch turns SSR on.' },
            {
                path: 'resources/js/components/LocalTime.tsx',
                anchor: 'export function LocalTime',
                note: 'Server renders UTC; the browser swaps in local time after hydration.',
            },
            {
                path: 'resources/js/components/Viewers.tsx',
                anchor: '<WhenMounted fallback=',
                lines: 3,
                note: 'The socket only exists in the browser, so SSR renders just you.',
            },
        ],
    },
    {
        id: 'app.transitions',
        title: 'View transitions between pages',
        area: 'App shell',
        summary:
            "Every full page-to-page visit animates with the browser's View Transitions API. `defaults.visitOptions` turns `viewTransition` on for plain GET navigations and leaves it off for partial reloads, polls, filters and form posts, which update in place. CSS names only `<main>` as the animated area, so the sidebar stays still, and `prefers-reduced-motion` switches the animation off.",
        laravel: [],
        inertia: ['viewTransition', 'defaults.visitOptions'],
        docs: [inertia('the-basics/view-transitions', 'view transitions')],
        refs: [
            { path: 'resources/js/app.tsx', anchor: 'visitOptions: (_href, options)', lines: 4 },
            { path: 'resources/js/app.tsx', anchor: 'function isPageNavigation' },
        ],
    },
    {
        id: 'app.stability',
        title: 'No layout shift: skeletons, gutters and the theme',
        area: 'App shell',
        summary:
            'Deferred and lazy props arrive after the page is drawn, so each placeholder uses the same box sizes as the content it stands in for and nothing below it moves when the data lands. The presence row has a fixed height. `scrollbar-gutter: stable` stops pages from sliding sideways when a scrollbar appears, and an inline script in the root view applies the dark theme before the first paint.',
        laravel: ['Root view'],
        inertia: ['<Deferred> fallback', '<WhenVisible> fallback'],
        docs: [rust('inertia', 'the-root-view'), inertia('data-props/deferred-props', 'deferred props')],
        refs: [
            { path: 'resources/js/pages/Projects/Show.tsx', anchor: 'function StatsSkeleton' },
            { path: 'resources/js/components/ActivityFeed.tsx', anchor: 'export function FeedSkeleton' },
            { path: 'resources/views/app.html', anchor: '<script>', lines: 8 },
        ],
    },
    {
        id: 'layout.shared',
        title: 'Shared props: the signed-in user on every page',
        area: 'App shell',
        summary:
            "`HandleInertiaRequests::share` runs on every Inertia request. It loads the user from the session guard, reads the session flash `status`, merges the user's feature flags, and shares lazily evaluated values (`unread`, `recent_projects`) that are only computed when included.",
        laravel: ['Inertia middleware', 'request.user()', 'Session', 'Feature flags'],
        inertia: ['Shared data', 'usePage()', 'Persistent layout', 'TypeScript InertiaConfig'],
        docs: [rust('inertia', 'shared-data'), inertia('data-props/shared-data', 'shared data')],
        refs: [
            { path: 'src/http/middleware/handle_inertia_requests.rs', anchor: 'async fn share' },
            {
                path: 'resources/js/types/inertia.d.ts',
                anchor: "declare module '@inertiajs/core'",
                note: 'Types shared props + flash for every usePage() call.',
            },
            { path: 'resources/js/layouts/AppLayout.tsx', anchor: 'const { auth, unread } = usePage().props' },
        ],
    },
    {
        id: 'layout.unread',
        title: 'Live unread badge',
        area: 'App shell',
        page: '/notifications',
        summary:
            "The bell count is a *live prop*. When the custom `Inbox` notification channel stores an item it dispatches `InboxUpdated`, which broadcasts on the private `users.{id}` channel. The event carries the new count in `broadcast_props`, so Inertia's Echo transport sets `unread` straight from the message, with no reload. No polling, no custom JS.",
        laravel: ['Broadcast events', 'Private channels', 'Channel authorization', 'Reverb'],
        inertia: ['Live props', 'Lazy props', 'Broadcast values'],
        docs: [rust('inertia', 'live-props'), rust('broadcasting'), rust('websockets')],
        refs: [
            { path: 'src/http/middleware/handle_inertia_requests.rs', anchor: 'unread => {', lines: 6 },
            {
                path: 'src/events/mod.rs',
                anchor: 'impl Broadcast for InboxUpdated',
                note: 'The private channel, and the new count sent as the `unread` prop.',
            },
            {
                path: 'src/routes/channels.rs',
                anchor: 'async fn own_channel',
                note: 'Only you may listen on your own channel.',
            },
            { path: 'src/notifications.rs', anchor: 'impl Inbox {' },
        ],
    },
    {
        id: 'layout.flash',
        title: 'Flash toasts',
        area: 'App shell',
        summary:
            'Handlers call `inertia::flash("toast", ..)` before redirecting. The value rides along on the next page only, and the layout shows it from Inertia’s global `flash` event, which fires once per response, so the same toast never shows twice on a re-render or Back. Session-flashed `status` values (set with `Redirect::with`) arrive as a shared prop instead.',
        laravel: ['inertia::flash', 'Redirect::with', 'Session flash'],
        inertia: ['Flash data', "router.on('flash')"],
        docs: [rust('inertia', 'flash-data'), inertia('data-props/flash-data', 'flash data')],
        refs: [
            { path: 'src/http/handlers/projects.rs', anchor: 'inertia::flash("toast", format!("Project', lines: 3 },
            { path: 'resources/js/layouts/AppLayout.tsx', anchor: 'function FlashToasts(' },
        ],
    },
    {
        id: 'layout.learning',
        title: 'This toggle: optimistic preference update',
        area: 'App shell',
        summary:
            'Flipping Learning mode sends `PATCH /preferences` with only `learning_mode`. The input uses `Sometimes<bool>` so omitted fields stay untouched, and the value lives inside a JSON column (`db::Json`). On the client, `router.patch(..., { optimistic })` updates the UI before the server answers and rolls back on failure.',
        laravel: ['Sometimes<T> inputs', 'JSON columns (db::Json)', 'update! macro'],
        inertia: ['Optimistic updates', 'router.patch', 'preserveScroll / only'],
        docs: [rust('validation'), rust('models'), inertia('the-basics/manual-visits', 'manual visits')],
        refs: [
            { path: 'src/http/handlers/preferences.rs', anchor: 'pub struct UpdatePreferences' },
            { path: 'src/models/user.rs', anchor: 'pub struct Preferences' },
            { path: 'resources/js/learn/LearningContext.tsx', anchor: 'router.patch(' },
        ],
    },
    {
        id: 'layout.banner',
        title: 'Maintenance banner (global feature flag)',
        area: 'App shell',
        page: '/admin/features',
        summary:
            '`maintenance_banner` is a scope-less flag. Admins flip it for everyone from the Feature flags page, and every page sees it through the shared `features` prop.',
        laravel: ['#[flag]', 'feature::active', 'feature::everyone()'],
        inertia: ['Shared data'],
        docs: [rust('feature-flags')],
        refs: [
            { path: 'src/features.rs', anchor: 'pub fn maintenance_banner' },
            { path: 'src/http/middleware/handle_inertia_requests.rs', anchor: 'let mut flags', lines: 5 },
        ],
    },
    {
        id: 'layout.nav',
        title: 'Navigation with prefetching',
        area: 'App shell',
        summary:
            'Hovering a link for 75ms fetches the next page in the background, so clicking feels instant. `PageLink` also tags the result by the data it shows. A task change sends `invalidateCacheTags: "work"`, which clears the pages that show work and keeps the rest; a change without tags clears them all. On Reports, `usePrefetch` knows the page came from that cache and offers a refresh. Recent projects come from the session, written by `projects::show` and shared lazily.',
        laravel: ['Session (put/get)', 'Lazy shared props'],
        inertia: ['<Link>', 'Prefetching', 'cacheTags', 'invalidateCacheTags', 'usePrefetch'],
        docs: [rust('inertia', 'prefetching'), inertia('data-props/prefetching', 'prefetching')],
        refs: [
            { path: 'resources/js/components/PageLink.tsx', anchor: 'function tagsFor(' },
            { path: 'resources/js/components/PageLink.tsx', anchor: 'export function PageLink(' },
            { path: 'resources/js/app.tsx', anchor: '// Pages prefetched before a change', lines: 7 },
            { path: 'resources/js/pages/Reports/Index.tsx', anchor: 'function Refresh(' },
            { path: 'src/http/handlers/projects.rs', anchor: 'fn remember_recent_project' },
        ],
    },

    // ─── Public pages ────────────────────────────────────────────────────────
    {
        id: 'public.head',
        title: 'Head metadata from Rust',
        area: 'Public pages',
        page: '/about',
        summary:
            'Titles, descriptions, Open Graph tags, and robots directives are built in Rust: app-wide defaults in `with_head`, per-route values with `.with_head(..)`, and per-request values with `head::merge`. With `serverHead: true`, Inertia swaps them on every visit.',
        laravel: ['Head builder', 'title_template', 'Robots'],
        inertia: ['serverHead'],
        docs: [rust('head')],
        refs: [
            { path: 'src/app.rs', anchor: '.with_head(|head, config| {' },
            { path: 'src/http/handlers/projects.rs', anchor: 'head::merge(' },
        ],
    },
    {
        id: 'public.about',
        title: 'Handler-less pages with route.inertia',
        area: 'Public pages',
        page: '/about',
        summary:
            'Static pages don\'t need a handler. `route.inertia("/about", "About")` renders a component directly, and `CacheHeaders` middleware lets browsers and CDNs cache it.',
        laravel: ['route.inertia', 'CacheHeaders middleware', 'permanent_redirect'],
        inertia: ['Page components'],
        docs: [rust('routing'), rust('middleware')],
        refs: [{ path: 'src/routes/web.rs', anchor: '.inertia("/about", "About")', lines: 7 }],
    },

    // ─── Auth ────────────────────────────────────────────────────────────────
    {
        id: 'auth.login',
        title: 'Rate-limited login',
        area: 'Authentication',
        page: '/login',
        summary:
            'The login handler validates a `#[laravel::input]` struct (`Password` never prints), checks a per-email+IP rate limit, then calls `auth.attempt(..).remember(..)`. `#[laravel::auth::page(login)]` tells the framework where to send guests who hit protected routes.',
        laravel: ['Session guard', 'auth.attempt', 'Rate limiting', 'Auth pages', '#[transform(lowercase)]'],
        inertia: ['<Form>', 'Validation errors', 'processing state'],
        docs: [rust('authentication'), rust('rate-limiting'), inertia('the-basics/forms', 'forms')],
        refs: [
            { path: 'src/http/handlers/auth/session.rs', anchor: 'pub struct Login' },
            { path: 'src/http/handlers/auth/session.rs', anchor: 'pub async fn store(' },
            { path: 'resources/js/pages/auth/Login.tsx', anchor: '<Form' },
        ],
    },
    {
        id: 'auth.register',
        title: 'Registration kicks off a durable workflow',
        area: 'Authentication',
        page: '/register',
        summary:
            'Validation covers uniqueness, confirmation, password strength (a `PasswordRule` registered in the container), and `accepted`. Creating the user fires a `Created<User>` model event; a listener starts the `OnboardUser` workflow, which sends a welcome email, *sleeps for two days*, then sends tips.',
        laravel: ['Validation rules', 'Model events', 'Listeners', 'Workflows (run.sleep)', 'Email verification'],
        inertia: ['<Form>', 'resetOnError'],
        docs: [rust('validation'), rust('workflows'), rust('verification')],
        refs: [
            { path: 'src/http/handlers/auth/registration.rs', anchor: 'pub struct Registration' },
            { path: 'src/listeners/mod.rs', anchor: 'pub async fn start_onboarding' },
            { path: 'src/workflows/onboard_user.rs', anchor: 'impl OnboardUser {' },
        ],
    },
    {
        id: 'auth.passwords',
        title: 'Password reset broker',
        area: 'Authentication',
        page: '/forgot-password',
        summary:
            '`Passwords<User>` sends signed reset links and validates tokens. The reset page checks the token up front (`valid` prop) so an expired link says so before you type anything. The request route is throttled to 3/min.',
        laravel: ['Passwords broker', 'Throttle middleware', 'Auth pages'],
        inertia: ['<Form>', 'Hidden inputs'],
        docs: [rust('passwords')],
        refs: [
            {
                path: 'src/http/handlers/auth/new_password.rs',
                anchor: '#[laravel::auth::page(reset_password)]',
                lines: 12,
            },
            { path: 'src/routes/web.rs', anchor: '.post("/forgot-password"', lines: 2 },
        ],
    },
    {
        id: 'auth.verify',
        title: 'Email verification gate',
        area: 'Authentication',
        summary:
            'App routes run behind a `verified()` middleware group (`Authenticate` + `RequireVerifiedEmail`). Verification links are signed URLs; resending is throttled.',
        laravel: ['MustVerifyEmail', 'Signed URLs', 'Middleware groups'],
        inertia: ['<Form>'],
        docs: [rust('verification')],
        refs: [
            { path: 'src/routes/web.rs', anchor: 'pub fn verified()' },
            { path: 'src/http/handlers/auth/email_verification.rs', anchor: '#[laravel::auth::page(verify_email)]' },
        ],
    },

    // ─── Dashboard ───────────────────────────────────────────────────────────
    {
        id: 'dashboard.stats',
        title: 'Cached stats from concurrent queries',
        area: 'Dashboard',
        page: '/dashboard',
        summary:
            'Four counts run concurrently with `task::try_join!` and the result is cached per user with `cache::flexible`: fresh for a minute, then still shown at once while new numbers are counted behind it, so nobody waits. `Task::open()` and `Task::overdue()` are reusable query conditions defined on the model.',
        laravel: ['cache::flexible', 'task::try_join!', 'Query conditions'],
        inertia: ['Regular props'],
        docs: [rust('cache'), rust('tasks'), rust('queries')],
        refs: [
            { path: 'src/http/handlers/dashboard.rs', anchor: 'let stats = cache::flexible', lines: 4 },
            { path: 'src/http/handlers/dashboard.rs', anchor: 'async fn stats_for' },
            { path: 'src/models/task.rs', anchor: 'pub fn overdue() -> Condition' },
        ],
    },
    {
        id: 'dashboard.activity',
        title: 'Deferred activity feed over a polymorphic relation',
        area: 'Dashboard',
        page: '/dashboard',
        summary:
            "The feed is an `inertia::defer` prop in the `feed` group. The page renders immediately, then Inertia fetches the feed in a second request. Each activity's `subject` is a `morph_to` relation that can be a Task or a Project.",
        laravel: ['Polymorphic relations (#[morph])', 'Eager loading', 'exists_where'],
        inertia: ['Deferred props', '<Deferred>', 'Prop groups'],
        docs: [
            rust('inertia', 'deferred-props'),
            rust('model-relationships'),
            inertia('data-props/deferred-props', 'deferred props'),
        ],
        refs: [
            { path: 'src/http/handlers/dashboard.rs', anchor: 'async fn activity_for' },
            { path: 'src/models/activity.rs', anchor: 'pub enum Subject' },
            { path: 'resources/js/pages/Dashboard.tsx', anchor: '<Deferred data="activity"', lines: 12 },
        ],
    },
    {
        id: 'dashboard.insights',
        title: 'Flag-gated insights with a rescue fallback',
        area: 'Dashboard',
        page: '/dashboard',
        summary:
            'Insights only exist for users with the `dashboard_insights` flag. The prop is deferred in its own group (so it loads in parallel with the feed) and marked `.rescue()`: if it fails, the page shows a fallback instead of an error. One grouped query counts every status.',
        laravel: ['Feature flags', 'group_by', 'with_count', 'Conditional props (if in props!)'],
        inertia: ['Deferred groups', '<Deferred rescue>'],
        docs: [rust('feature-flags'), rust('queries'), rust('inertia', 'deferred-props')],
        refs: [
            { path: 'src/http/handlers/dashboard.rs', anchor: 'if insights {', lines: 5 },
            { path: 'src/http/handlers/dashboard.rs', anchor: 'async fn insights_for' },
            { path: 'src/features.rs', anchor: 'pub fn dashboard_insights' },
        ],
    },
    {
        id: 'dashboard.pulse',
        title: 'System pulse via polling',
        area: 'Dashboard',
        page: '/dashboard',
        summary:
            '`pulse` is a lazy prop the page polls every 5 seconds with `usePoll(5000, { only: ["pulse"] })`, so only that one value is recomputed. It reads live queue sizes from the queue manager.',
        laravel: ['Lazy props', 'queue::manager().sizes'],
        inertia: ['usePoll', 'Partial reloads (only)'],
        docs: [rust('inertia', 'polling'), rust('queues'), inertia('data-props/polling', 'polling')],
        refs: [
            { path: 'src/http/handlers/dashboard.rs', anchor: 'async fn pulse()' },
            { path: 'resources/js/pages/Dashboard.tsx', anchor: 'usePoll(', lines: 3 },
        ],
    },
    {
        id: 'dashboard.tips',
        title: 'Tips resolved once per day',
        area: 'Dashboard',
        page: '/dashboard',
        summary:
            '`inertia::once(..).until(1.days())` resolves the tips once, caches them in the browser, and skips sending them again until they expire.',
        laravel: ['inertia::once'],
        inertia: ['Once props'],
        docs: [rust('inertia', 'lazy-deferred-and-other-props')],
        refs: [{ path: 'src/http/handlers/dashboard.rs', anchor: 'tips => inertia::once', lines: 1 }],
    },

    // ─── Projects ────────────────────────────────────────────────────────────
    {
        id: 'projects.index',
        title: 'Filterable project list',
        area: 'Projects',
        page: '/projects',
        summary:
            "`#[laravel::query]` turns the query string into a validated struct. The handler queries through a `belongs_to_many` relation and adds `tasks_count`/`open_tasks_count` with `with_count`, where `open_tasks` is a filtered `has_many`. The search box calls `router.get` with `preserveState` and `replace` so typing doesn't spam history.",
        laravel: ['#[laravel::query]', 'belongs_to_many', 'with_count', 'Filtered relations'],
        inertia: ['router.get', 'preserveState', 'replace', 'useRemember'],
        docs: [rust('validation'), rust('model-relationships'), inertia('the-basics/manual-visits', 'manual visits')],
        refs: [
            { path: 'src/http/handlers/projects.rs', anchor: 'pub struct ProjectFilters' },
            { path: 'src/http/handlers/projects.rs', anchor: 'pub async fn index(' },
            { path: 'resources/js/pages/Projects/Index.tsx', anchor: 'router.get(', lines: 4 },
        ],
    },
    {
        id: 'projects.create',
        title: 'Creating a project in a dialog',
        area: 'Projects',
        page: '/projects',
        summary:
            'The dialog closes as soon as you submit, and the new card is already in the list. `#[laravel::input(fills = Project)]` validates the body and is spread into `create!(Project { owner: &user, ..input })`, a `creating` hook generates the slug, and the owner is attached through the pivot. `Redirect::back()` keeps you on the same page. If the server refuses, Inertia removes the card and the dialog reopens with what you typed.',
        laravel: ['Input fills', 'create! macro', 'Model hooks', 'Pivot (join_row)', 'Redirect::back'],
        inertia: ['useForm', 'Optimistic updates', 'Rollback on error'],
        docs: [
            rust('models'),
            rust('validation'),
            rust('model-relationships'),
            inertia('the-basics/optimistic-updates', 'optimistic updates'),
        ],
        refs: [
            {
                path: 'resources/js/components/NewProjectDialog.tsx',
                anchor: 'const submit = (event',
                note: 'Closes first, reopens on error.',
            },
            { path: 'src/http/handlers/projects.rs', anchor: 'pub struct NewProject' },
            { path: 'src/http/handlers/projects.rs', anchor: 'pub async fn store(' },
            { path: 'src/models/project.rs', anchor: 'impl Hooks for Project' },
        ],
    },
    {
        id: 'projects.edit',
        title: 'Editing: policies in validation, encrypted secrets, custom errors',
        area: 'Projects',
        summary:
            'The input authorizes itself with `#[validate(authorize(ProjectPolicy::update, route("project")))]`. The webhook secret is stored as `Encrypted<String>`. Saving an archived project returns a `ProjectArchived` error, which `with_errors` maps to HTTP 423 and renders as an Inertia page.',
        laravel: ['Authorization in validation', 'Encrypted<String>', 'Custom error rendering', 'URL validation'],
        inertia: ['Error pages', '<Form>'],
        docs: [
            rust('authorization'),
            rust('encryption'),
            rust('errors'),
            rust('inertia', 'rendering-an-error-as-a-page'),
        ],
        refs: [
            { path: 'src/http/handlers/projects.rs', anchor: 'pub struct EditProject' },
            { path: 'src/support/errors.rs', anchor: 'pub struct ProjectArchived' },
            { path: 'src/app.rs', anchor: '.status::<ProjectArchived>(423)', lines: 12 },
        ],
    },
    {
        id: 'projects.policy',
        title: 'Project policy',
        area: 'Projects',
        summary:
            "`#[policy]` structs hold authorization logic. `before` lets admins do anything; `view` hides projects you're not in with `Access::deny_as_not_found()` (a 404, not a 403, so URLs don't leak). Handlers call `user.authorize(..)` and send `can` flags to the page.",
        laravel: ['#[policy]', 'Access::deny_as_not_found', 'user.can / authorize'],
        inertia: ['Props-driven UI'],
        docs: [rust('authorization')],
        refs: [{ path: 'src/models/project.rs', anchor: 'impl ProjectPolicy {' }],
    },
    {
        id: 'projects.tasks',
        title: 'Task table: edit in place, live for everyone',
        area: 'Projects',
        summary:
            '`tasks` is a lazy prop that is also live on `TaskChanged`, at most once a second. Status, priority, due date and assignee change inside their cells: each one sends a `PATCH` with a single field and updates the row before the server answers. Sorting and filtering happen in the browser, because every task is already here.',
        laravel: ['Lazy + live props', 'Sometimes<T> PATCH', 'Private channel auth'],
        inertia: ['Live props', 'throttle', 'Optimistic updates', 'router.replace'],
        docs: [rust('inertia', 'live-props'), rust('events'), rust('broadcasting')],
        refs: [
            { path: 'src/http/handlers/projects.rs', anchor: 'tasks => inertia::lazy', lines: 13 },
            { path: 'resources/js/components/tasks/TaskTable.tsx', anchor: 'function Row({' },
            { path: 'src/routes/channels.rs', anchor: 'async fn project_member' },
        ],
    },
    {
        id: 'projects.stats',
        title: 'Stats pushed to every page by value',
        area: 'Projects',
        summary:
            'Stats are deferred and cached for 10 minutes. Each task change dispatches `RefreshProjectStats`, a debounced job: a burst of 20 edits computes them once. It broadcasts `ProjectStatsRefreshed`, whose `broadcast_props` holds the new value of the `stats` prop, so Inertia writes it into every open page and no browser asks the server. `useProp("stats")` reads a prop by name and says when it is loading. Your own edits update the numbers at once.',
        laravel: ['Debounced jobs', 'cache::remember / put', 'broadcast_props', 'Broadcasting from a job'],
        inertia: ['<Deferred>', 'Live props by value', 'useProp', 'Optimistic updates'],
        docs: [rust('queues'), rust('cache'), rust('inertia', 'broadcast-new-values')],
        refs: [
            { path: 'src/actions/project_stats.rs', anchor: 'pub async fn refresh(' },
            { path: 'src/events/mod.rs', anchor: 'impl Broadcast for ProjectStatsRefreshed' },
            { path: 'src/jobs/refresh_project_stats.rs', anchor: 'impl RefreshProjectStats {' },
            { path: 'resources/js/pages/Projects/Show.tsx', anchor: 'function ProjectProgress(' },
            { path: 'resources/js/hooks/useTaskActions.ts', anchor: 'function withTasks(' },
        ],
    },
    {
        id: 'projects.activity',
        title: 'Activity loaded when scrolled into view',
        area: 'Projects',
        summary:
            '`activity` is an `inertia::optional` prop. It is never sent unless asked for. `<WhenVisible data="activity">` requests it when the panel nears the screen. After that, each task change asks for it in the same response as the tasks. A response that isn’t partial leaves the prop out, and the skeleton would come back, so every form on this page names what it needs with `only`. The card has one height in every state, so the page never moves.',
        laravel: ['inertia::optional', 'morph queries (subject.is)'],
        inertia: ['<WhenVisible>', 'Optional props'],
        docs: [rust('inertia', 'load-when-visible'), inertia('data-props/load-when-visible', 'load when visible')],
        refs: [
            { path: 'src/http/handlers/projects.rs', anchor: 'activity => inertia::optional', lines: 16 },
            { path: 'resources/js/pages/Projects/Show.tsx', anchor: '<WhenVisible', lines: 4 },
        ],
    },
    {
        id: 'projects.presence',
        title: "Who's viewing (presence channel)",
        area: 'Projects',
        summary:
            "A presence channel, `projects.{id}.viewers`, returns each member's public summary from its authorization callback. `useEchoPresence` receives `here`/`joining`/`leaving` callbacks to keep the avatar stack current.",
        laravel: ['Presence channels', 'Member payloads'],
        inertia: ['Echo (useEchoPresence)'],
        docs: [rust('broadcasting', 'public-and-presence-channels')],
        refs: [
            { path: 'src/routes/channels.rs', anchor: 'async fn project_viewer' },
            { path: 'resources/js/components/Viewers.tsx', anchor: 'export function Viewers' },
        ],
    },
    {
        id: 'projects.new-task',
        title: 'New task → event → queued notification',
        area: 'Projects',
        summary:
            'The dialog, the inline table row and the board columns all post here. The errors use the `task` bag, so they never collide with the invite form. The input authorizes against the project, and `invalid!` adds a rule across fields. A task created outside “To do” goes through the same action as a status change, so adding one to Review starts the review workflow. Assigning someone dispatches `TaskAssigned`; a *queued* listener sends the notice by mail **and** to the Inbox.',
        laravel: [
            'Form error bags',
            'invalid!',
            'Queued listeners',
            'Notifications (mail + custom channel)',
            'Mailables',
        ],
        inertia: ['errorBag', 'Optimistic updates'],
        docs: [rust('validation'), rust('notifications'), rust('mail'), rust('events')],
        refs: [
            { path: 'resources/js/components/tasks/NewTaskDialog.tsx', anchor: 'const submit = (event' },
            { path: 'src/http/handlers/project_tasks.rs', anchor: 'pub struct NewTask' },
            { path: 'src/http/handlers/project_tasks.rs', anchor: 'pub async fn store(' },
            { path: 'src/listeners/mod.rs', anchor: 'pub async fn notify_assignee' },
            { path: 'src/notifications.rs', anchor: 'impl TaskAssignedNotice {', nth: 2 },
        ],
    },
    {
        id: 'projects.members',
        title: 'Inviting members (pivot with a role)',
        area: 'Projects',
        summary:
            'Members live in `project_user` with a `role`, modelled by `#[join_row] Membership`. The invite input validates `exists(User::email)` with a custom message and uses the `invite` error bag. The removal route takes two route params with `Params<(String, i64)>`.',
        laravel: ['belongs_to_many + #[join_row]', 'exists rule', 'invalid!', 'Notifications'],
        inertia: ['<Form errorBag="invite">', '<Link method="delete">'],
        docs: [rust('model-relationships'), rust('validation')],
        refs: [
            { path: 'src/http/handlers/project_members.rs', anchor: 'pub struct Invitation' },
            { path: 'src/models/project.rs', anchor: 'pub struct Membership' },
        ],
    },
    {
        id: 'projects.export',
        title: 'CSV export as a job chain',
        area: 'Projects',
        summary:
            'Exporting starts a chain: `WriteExport` stores the CSV, and only when it succeeds does `EmailExport` send it and drop an Inbox notice. If either job fails for good, the chain’s `catch` callback tells you. Job middleware wraps `WriteExport` so one project never exports twice at once: the second job goes back to the queue. Webhooks use middleware too, limited to 5 a second per project. The route is throttled to 2 a minute.',
        laravel: ['Job chains', 'Job middleware', 'cache::lock', 'Storage', 'Mail attachments', 'Throttle'],
        inertia: ['Async visits'],
        docs: [rust('queues', 'job-chains'), rust('queues', 'job-middleware'), rust('mail')],
        refs: [
            { path: 'src/http/handlers/project_exports.rs', anchor: 'queue::chain((', lines: 14 },
            { path: 'src/jobs/export_project.rs', anchor: 'impl WriteExport {' },
            { path: 'src/jobs/export_project.rs', anchor: 'impl ExportFailed {' },
            { path: 'src/jobs/middleware.rs', anchor: 'pub async fn without_overlapping(' },
            { path: 'src/mail.rs', anchor: 'pub struct ExportReady' },
        ],
    },
    {
        id: 'projects.streams',
        title: 'Streamed responses: progress and JSON',
        area: 'Projects',
        page: '/projects',
        summary:
            'While an export runs, the button shows its progress. The jobs write it to the cache, and `GET /projects/{project}/export` answers with an `EventStream` that stays open and sends each change as a server-sent event. The browser reads it with `EventSource` and closes it at `</stream>`. “Download JSON” is a `JsonStream` over a query `cursor`: rows go from the database to the browser one at a time, so memory stays flat however long the list is.',
        laravel: ['EventStream::channel', 'JsonStream', 'cursor()', 'cache::put'],
        inertia: [],
        docs: [rust('responses', 'event-streams'), rust('responses', 'streamed-json-responses')],
        refs: [
            { path: 'src/http/handlers/project_exports.rs', anchor: 'pub async fn show(' },
            { path: 'src/http/handlers/project_tasks.rs', anchor: 'pub async fn index(' },
            { path: 'src/actions/export_progress.rs', anchor: 'pub async fn put(' },
            { path: 'resources/js/components/ExportMenu.tsx', anchor: 'function useExportProgress(' },
        ],
    },
    {
        id: 'projects.archive',
        title: 'Archive is a sub-resource',
        area: 'Projects',
        summary:
            'Instead of a custom `archive` verb, archiving is `POST /projects/{project}/archive` and restoring is `DELETE` on the same URL, in its own `project_archives` handler module.',
        laravel: ['Resource-oriented handlers', 'Activity log'],
        inertia: ['<Link method="post" as="button">'],
        docs: [rust('handlers'), rust('routing')],
        refs: [{ path: 'src/http/handlers/project_archives.rs', anchor: 'pub async fn store(' }],
    },
    {
        id: 'projects.board',
        title: 'Kanban board: feature-gated, optimistic drag and drop',
        area: 'Projects',
        summary:
            'The route is wrapped in `RequireFeature::new(features::kanban_board).otherwise(..)`. The flag is on for admins and for a 50% `Lottery` of everyone else. Dropping a card, or using its menu on a keyboard or phone, sends `PATCH /tasks/{id}` with only `status`. The card moves at once and the live prop syncs everyone else.',
        laravel: ['RequireFeature middleware', 'Lottery', 'Sometimes<T> PATCH'],
        inertia: ['Optimistic updates', 'Live props', 'router.patch'],
        docs: [
            rust('feature-flags', 'middleware'),
            rust('lottery'),
            inertia('the-basics/optimistic-updates', 'optimistic updates'),
        ],
        refs: [
            { path: 'src/routes/web.rs', anchor: '.get("/projects/{project}/board"', lines: 5 },
            { path: 'src/features.rs', anchor: 'pub fn kanban_board' },
            { path: 'resources/js/components/tasks/TaskBoard.tsx', anchor: 'const drop = (' },
            { path: 'resources/js/hooks/useTaskActions.ts', anchor: 'const update = useCallback(' },
        ],
    },

    // ─── Events ──────────────────────────────────────────────────────────────
    {
        id: 'events.flow',
        title: 'One change, followed all the way',
        area: 'Events',
        summary:
            '`update!` saves the task and fires `Updated<Task>` with the list of changed columns. One listener turns them into a sentence (“moved “Write copy” to Done”), stores it as an activity, and broadcasts `TaskChanged` on the project and task channels. `to_others` skips the tab that made the change: its own response already carries the new props, so it would only load them twice. A deleted task is announced to its project only, and `TaskDeleted` tells anyone on its page to leave, because reloading a missing task would show a 404.',
        laravel: ['Model events', 'event.changes', 'to_others', 'Custom Broadcast', 'Private channels'],
        inertia: ['Live props'],
        docs: [rust('models', 'events'), rust('events'), rust('broadcasting', 'custom-broadcasts')],
        refs: [
            { path: 'src/listeners/mod.rs', anchor: 'pub async fn record_task_updated' },
            { path: 'src/listeners/mod.rs', anchor: 'async fn describe_task_changes' },
            { path: 'src/events/mod.rs', anchor: 'impl Broadcast for TaskChanged' },
            { path: 'src/routes/channels.rs', anchor: 'async fn task_viewer' },
            { path: 'tests/tasks.rs', anchor: 'async fn a_deleted_task_is_only' },
        ],
    },
    {
        id: 'events.actor',
        title: 'Who did it: the request context',
        area: 'Events',
        summary:
            'A model event knows what changed but not who changed it. `remember_actor` puts the user’s ID in the request’s hidden context, and listeners read it back without it being passed through every function. A review runs on a worker, so the workflow sets the reviewer itself.',
        laravel: ['context::add_hidden', 'Middleware', 'broadcast::fake'],
        inertia: [],
        docs: [rust('context', 'hidden-values'), rust('middleware')],
        refs: [
            { path: 'src/support/actor.rs', anchor: 'pub fn set(' },
            { path: 'src/http/middleware/mod.rs', anchor: 'pub async fn remember_actor' },
            { path: 'tests/tasks.rs', anchor: 'async fn a_change_names_who_made_it' },
        ],
    },
    {
        id: 'events.client',
        title: 'Telling you what a teammate did',
        area: 'Events',
        page: '/projects',
        summary:
            'Live props refresh the data. A small listener on the same channel adds a toast, skipping your own changes. It removes only its own listener: `useEcho` leaves the whole channel on unmount, which would cut off Inertia’s live props too. It runs inside `<WhenMounted>`, because there is no socket on the server.',
        laravel: ['Broadcast payload'],
        inertia: ['Echo', '<WhenMounted>'],
        docs: [rust('broadcasting', 'listening-for-events'), rust('inertia', 'live-props')],
        refs: [
            { path: 'resources/js/hooks/useLiveEvent.ts', anchor: 'export function useLiveEvent' },
            { path: 'resources/js/pages/Projects/Show.tsx', anchor: 'function TeammateToasts(' },
            { path: 'resources/js/pages/Tasks/Show.tsx', anchor: 'function LeaveWhenDeleted(' },
        ],
    },

    // ─── Interface ───────────────────────────────────────────────────────────
    {
        id: 'ui.optimistic',
        title: 'Optimistic updates in one hook',
        area: 'Interface',
        summary:
            'Adding, editing and deleting a task all go through `useTaskActions`. Each passes an `optimistic` callback that returns the changed props. Inertia shows them at once, replays the callbacks while several requests are running, and restores the old props if one fails. New rows are sorted the same way the server sorts, so they don’t jump when the real ones arrive.',
        laravel: ['Sometimes<T>'],
        inertia: ['optimistic', 'only', 'preserveUrl', 'onError'],
        docs: [inertia('the-basics/optimistic-updates', 'optimistic updates')],
        refs: [
            { path: 'resources/js/hooks/useTaskActions.ts', anchor: 'const add = useCallback(' },
            { path: 'resources/js/hooks/useTaskActions.ts', anchor: 'export function sortTasks(' },
        ],
    },
    {
        id: 'ui.async',
        title: 'Async visits and fresh prefetches',
        area: 'Interface',
        page: '/search',
        summary:
            'A normal visit cancels the one before it. That suits search-as-you-type, where only the last answer matters. An `async` visit runs beside the others, which suits uploads, invitations and exports: they finish even when you open another page. Optimistic visits are always async. Links prefetch on hover, and a write clears the prefetched pages it makes out of date.',
        laravel: ['Partial reloads'],
        inertia: ['async', 'only', 'prefetch', 'router.flushAll', 'invalidateCacheTags', 'showProgress'],
        docs: [inertia('the-basics/manual-visits', 'manual visits'), rust('inertia', 'prefetching')],
        refs: [
            { path: 'resources/js/pages/Search/Index.tsx', anchor: 'const run = ()' },
            { path: 'resources/js/pages/Tasks/Show.tsx', anchor: '// Async, so a long upload', lines: 3 },
            { path: 'resources/js/app.tsx', anchor: '// Pages prefetched before a change', lines: 7 },
        ],
    },
    {
        id: 'ui.instant',
        title: 'Instant visits from task rows',
        area: 'Interface',
        page: '/tasks',
        summary:
            'A task row already knows the title, status and project. Its link names the target `component` and builds `pageProps` from that row, so Inertia shows the task page at once and asks the server at the same time. The parts the row doesn’t know, such as comments, show placeholders until the answer arrives. Rows don’t prefetch: a long list would fetch a page for every row you pass over.',
        laravel: [],
        inertia: ['Instant visits', 'component', 'pageProps'],
        docs: [inertia('the-basics/instant-visits', 'instant visits')],
        refs: [
            { path: 'resources/js/components/tasks/TaskLink.tsx', anchor: 'export function TaskLink(' },
            { path: 'resources/js/pages/Tasks/Show.tsx', anchor: '{comments ? (', lines: 5 },
        ],
    },
    {
        id: 'ui.inline-add',
        title: 'Adding rows inline, one after another',
        area: 'Interface',
        summary:
            'Enter adds the task and leaves the cursor ready for the next one. The row keeps the status, priority, date and assignee you chose, so similar tasks go quickly. If the server refuses one, its text and the reason come back.',
        laravel: ['Form error bags'],
        inertia: ['Optimistic updates', 'errorBag'],
        docs: [inertia('the-basics/forms', 'forms')],
        refs: [{ path: 'resources/js/components/tasks/TaskTable.tsx', anchor: 'function InlineNewTask(' }],
    },
    {
        id: 'ui.form-parts',
        title: 'Form parts that read their form',
        area: 'Interface',
        page: '/profile',
        summary:
            '`useFormContext` gives a component inside `<Form>` the form’s state, so a submit button or a progress bar needs no props. `disableWhileProcessing` makes the whole form inert while it saves. An upload is async and carries on when you open another page, so the task’s upload form has a Cancel button, and the profile form uses `cancelOnUnmount` to stop when you leave.',
        laravel: [],
        inertia: ['useFormContext', 'disableWhileProcessing', 'cancelOnUnmount', 'cancel()'],
        docs: [inertia('the-basics/forms', 'forms'), inertia('the-basics/file-uploads', 'file uploads')],
        refs: [
            { path: 'resources/js/components/FormParts.tsx', anchor: 'export function SubmitButton(' },
            { path: 'resources/js/components/FormParts.tsx', anchor: 'export function UploadProgress(' },
            { path: 'resources/js/pages/Profile/Edit.tsx', anchor: 'disableWhileProcessing', lines: 4 },
        ],
    },
    {
        id: 'ui.http',
        title: 'Plain JSON, client flash and lost connections',
        area: 'Interface',
        page: '/tasks',
        summary:
            'Not every request is a page visit. The New task dialog asks for a project’s members with `useHttp`, which has the same state as `useForm` but returns plain JSON and leaves the page alone. `router.flash` shows a toast from the browser through the same path as a server flash. `router.on("networkError")` catches a lost connection once for the whole app; the comment form also uses `onNetworkError` to give your text back.',
        laravel: ['Json<T>', 'with_count on a filtered relationship', '#[serde(flatten)]'],
        inertia: ['useHttp', 'router.flash', 'networkError', 'onNetworkError'],
        docs: [
            inertia('the-basics/http-requests', 'HTTP requests'),
            inertia('data-props/flash-data', 'flash data'),
            rust('responses', 'strings-and-json'),
        ],
        refs: [
            { path: 'src/http/handlers/project_members.rs', anchor: 'pub async fn index(' },
            {
                path: 'resources/js/components/tasks/NewTaskInProjectDialog.tsx',
                anchor: 'const people = useHttp',
                lines: 9,
            },
            { path: 'resources/js/app.tsx', anchor: "router.on('networkError'", lines: 4 },
        ],
    },
    {
        id: 'ui.page-details',
        title: 'Layout props, scroll regions and head keys',
        area: 'Interface',
        page: '/projects',
        summary:
            'A page can hand values to its persistent layout: every page inside a project sets `layout = ({ project }) => ({ project: project.slug })`, and the sidebar marks that project. The activity feed is a `scroll-region`, so Back restores how far you had scrolled in it. Tags with the same `head-key` replace each other: the project page swaps the layout’s `theme-color` for its own. “Load earlier” comments uses `preserveErrors`, or the reload would clear the message of a form that failed.',
        laravel: [],
        inertia: ['Layout props', 'scroll-region', 'head-key', 'preserveErrors'],
        docs: [
            inertia('the-basics/layouts', 'layouts'),
            inertia('advanced/scroll-management', 'scroll management'),
            inertia('the-basics/title-and-meta', 'title and meta'),
        ],
        refs: [
            { path: 'resources/js/layouts/AppLayout.tsx', anchor: 'export default function AppLayout(' },
            { path: 'resources/js/pages/Projects/Show.tsx', anchor: 'Show.layout =', lines: 1 },
            { path: 'resources/js/pages/Projects/Show.tsx', anchor: 'scroll-region=""', lines: 2 },
            { path: 'resources/js/pages/Tasks/Show.tsx', anchor: 'preserveErrors: true', lines: 1 },
        ],
    },
    {
        id: 'ui.views',
        title: 'List and board: one page, two views',
        area: 'Interface',
        summary:
            'Both URLs render the same component with a different `view` prop, so switching keeps your filter, scroll and live connection. Even the switch is optimistic. The status filter doesn’t ask the server at all: `router.push` adds a history entry with a changed `filters` prop, so Back returns to the filter before it.',
        laravel: ['Shared handler', 'RequireFeature'],
        inertia: ['Optimistic GET visit', 'router.push', 'preserveState'],
        docs: [inertia('the-basics/manual-visits', 'manual visits')],
        refs: [
            { path: 'src/http/handlers/project_board.rs', anchor: 'pub async fn show(' },
            { path: 'resources/js/pages/Projects/Show.tsx', anchor: 'const show = (next' },
            { path: 'resources/js/pages/Projects/Show.tsx', anchor: 'const filter = (next' },
        ],
    },
    {
        id: 'ui.design-system',
        title: 'shadcn/ui components',
        area: 'Interface',
        summary:
            'Selects, date pickers, dialogs, menus, tables, switches and toasts come from shadcn/ui (built on Base UI), in `components/ui`. Two thin wrappers add what the app needs: `OptionSelect` renders its label on the server and fills a hidden input for `<Form>`, and `DatePicker` turns a calendar into a `YYYY-MM-DD` value.',
        laravel: [],
        inertia: ['Works with <Form> and SSR'],
        docs: [
            { label: 'shadcn/ui', href: 'https://ui.shadcn.com/docs/components' },
            { label: 'Base UI', href: 'https://base-ui.com/react/components' },
        ],
        refs: [
            { path: 'resources/js/components/OptionSelect.tsx', anchor: 'export function OptionSelect(' },
            { path: 'resources/js/components/DatePicker.tsx', anchor: 'export function DatePicker(' },
            { path: 'resources/js/components/ConfirmDialog.tsx', anchor: 'export function ConfirmDialog(' },
        ],
    },

    // ─── Tasks ───────────────────────────────────────────────────────────────
    {
        id: 'tasks.index',
        title: 'Search or filter, then paginate',
        area: 'Tasks',
        page: '/tasks',
        summary:
            "The query struct builds one filtered model query. With a search term, its matching IDs narrow `Task::search(..)` (the model is `#[model(searchable)]`, title weighted ×3), because search engines can't index enum columns; otherwise it runs directly. Both paginate 12 per page and `.appends(&filters)` keeps filters in every page link.",
        laravel: ['Full-text search', 'paginate + appends', 'Optional filters'],
        inertia: ['Pagination links', 'router.get with preserveState'],
        docs: [rust('search'), rust('pagination')],
        refs: [
            { path: 'src/http/handlers/tasks.rs', anchor: 'pub async fn index(' },
            { path: 'src/models/task.rs', anchor: 'pub struct Task {' },
            { path: 'resources/js/components/Pagination.tsx', anchor: 'export function Pagination' },
        ],
    },
    {
        id: 'tasks.create',
        title: 'Adding a task from My tasks',
        area: 'Tasks',
        page: '/tasks',
        summary:
            'The dialog lists the active projects where you’re an owner or editor, then posts to that project. The query filters on `role`, a column of the members table, through `.joined()`.',
        laravel: ['joined()', 'Join-row columns', 'Lazy props'],
        inertia: ['useForm', 'only'],
        docs: [rust('model-relationships', 'filtering-by-join-row-columns')],
        refs: [
            { path: 'src/http/handlers/tasks.rs', anchor: 'async fn writable_projects' },
            { path: 'resources/js/components/tasks/NewTaskInProjectDialog.tsx', anchor: 'const submit = (event' },
        ],
    },
    {
        id: 'tasks.edit',
        title: 'Inline editing with PATCH + Sometimes<T>',
        area: 'Tasks',
        summary:
            'Every field in `EditTask` is `Sometimes<T>`: absent means "don\'t touch", `null` means "clear". `update!(task { ..input })` applies only what was sent. `actions::tasks::changed` then reacts: assignment events, starting or cancelling the review workflow, or completing the task.',
        laravel: ['Sometimes<T>', 'update! macro', 'Actions', 'invalid!'],
        inertia: ['useForm', 'isDirty', 'transform', 'recentlySuccessful'],
        docs: [rust('validation'), rust('models'), inertia('the-basics/forms', 'useForm')],
        refs: [
            { path: 'src/http/handlers/tasks.rs', anchor: 'pub struct EditTask' },
            { path: 'src/actions/tasks.rs', anchor: 'pub async fn changed(' },
            { path: 'resources/js/pages/Tasks/Show.tsx', anchor: 'const form = useForm(', lines: 10 },
        ],
    },
    {
        id: 'tasks.review',
        title: 'Review: a workflow that waits for people',
        area: 'Tasks',
        summary:
            'Moving a task to Review starts the `ReviewTask` workflow. It counts and asks the reviewers as two parallel steps, then reads votes from an *inbox* and **suspends** between them, for up to three days each. Two different approvals complete the task (one, if there is only one reviewer) and a request for changes sends it back. The approval email holds a signed *resume URL* that votes in one click, for its own reviewer only. A project can also wait for outside checks first: the workflow sends its webhook a *webhook URL* to POST the result to.',
        laravel: ['Durable workflows', 'inbox_for', 'Parallel steps', 'resume_url & webhook_url', 'wait_for + timeout'],
        inertia: ['<Form errorBag="review">'],
        docs: [rust('workflows', 'inboxes'), rust('workflows', 'resume-urls'), rust('workflows', 'parallel-steps')],
        refs: [
            { path: 'src/workflows/review_task.rs', anchor: 'impl ReviewTask {' },
            { path: 'src/workflows/review_task.rs', anchor: 'async fn ask_reviewers(' },
            { path: 'src/workflows/review_task.rs', anchor: 'async fn request_checks(' },
            { path: 'src/http/handlers/task_approvals.rs', anchor: 'pub async fn show(' },
            { path: 'src/http/handlers/task_reviews.rs', anchor: 'pub async fn store(' },
        ],
    },
    {
        id: 'tasks.comments',
        title: 'Merged comments that update themselves',
        area: 'Tasks',
        summary:
            'The page loads the ten newest comments as a *merge prop*. “Load earlier” asks for the rows before the oldest one, and the server marks that answer as a prepend, so Inertia puts them in front. `match_on("id")` updates a comment that is already there instead of adding it twice. Posting sends `reset`, which replaces the list, so the optimistic draft is swapped for the real row. Other people’s comments arrive inside the `CommentPosted` broadcast and `router.appendToProp` adds them without a request. (A merge prop can’t also be live.) The “someone is typing…” hint is a *client event*: browsers whisper to each other through Reverb.',
        laravel: ['merge() + match_on()', 'Prepend when paging back', 'Throttle', 'Broadcast with the data inside'],
        inertia: ['Merge props', 'reset', 'router.appendToProp / replaceProp', 'Echo whisper'],
        docs: [
            rust('inertia', 'lazy-deferred-and-other-props'),
            rust('broadcasting', 'client-events'),
            inertia('data-props/merging-props', 'merging props'),
        ],
        refs: [
            { path: 'src/http/handlers/tasks.rs', anchor: 'comments => inertia::lazy', lines: 4 },
            { path: 'src/http/handlers/tasks.rs', anchor: 'async fn comments_before' },
            { path: 'src/events/mod.rs', anchor: 'pub struct CommentPosted' },
            { path: 'resources/js/pages/Tasks/Show.tsx', anchor: 'function LiveComments(' },
            { path: 'resources/js/pages/Tasks/Show.tsx', anchor: 'const loadEarlier = ', lines: 8 },
            { path: 'resources/js/pages/Tasks/Show.tsx', anchor: 'function useTyping(' },
        ],
    },
    {
        id: 'tasks.likes',
        title: 'Likes: find or create, counters and row locks',
        area: 'Tasks',
        page: '/tasks',
        summary:
            'A like is a row, found or created in one call. The unique index means two quick clicks can’t add two, and `found_or_created` says whether this request added it, so the counter only moves then. `likes_count += 1` becomes `likes_count = likes_count + 1` in SQL, so no update is lost. `lock_for_update` holds the comment’s row on MySQL and PostgreSQL; SQLite has no row locks, so `transaction_with_attempts` retries instead. Who liked what differs per viewer, so the broadcast only tells each page to fetch its own `likes` prop.',
        laravel: [
            'first_or_create',
            'found_or_created',
            '+= in update!',
            'lock_for_update',
            'transaction_with_attempts',
        ],
        inertia: ['Optimistic updates', 'Live props', 'useProp'],
        docs: [
            rust('models', 'finding-or-creating-models'),
            rust('queries', 'pessimistic-locking'),
            rust('database', 'retrying-concurrency-failures'),
        ],
        refs: [
            { path: 'src/http/handlers/comment_likes.rs', anchor: 'pub async fn store(' },
            { path: 'src/http/handlers/comment_likes.rs', anchor: 'async fn locked(' },
            {
                path: 'database/migrations/2026_12_02_000003_create_comment_likes_table.rs',
                anchor: 'pub async fn migrate(',
            },
            { path: 'resources/js/pages/Tasks/Show.tsx', anchor: 'function LikeButton(' },
        ],
    },
    {
        id: 'tasks.copy',
        title: 'Duplicating a task',
        area: 'Tasks',
        page: '/tasks',
        summary:
            '`..task.replicate()` copies a model’s columns into a new `create!`, without its ID and timestamps. Fields written before it win, so the copy is yours and back in “To do”, and `except` leaves out the completion date. The checklist is copied in the same transaction.',
        laravel: ['replicate().except()', 'create_many', 'db::transaction'],
        inertia: ['router.post'],
        docs: [rust('models', 'replicating-models')],
        refs: [{ path: 'src/http/handlers/task_copies.rs', anchor: 'pub async fn store(' }],
    },
    {
        id: 'tasks.attachments',
        title: 'File uploads & private downloads',
        area: 'Tasks',
        summary:
            '`UploadedFile` is validated (`max_kilobytes`, `mimes`) and stored on the private disk. Downloads go through a handler that authorizes first, then streams with `storage::download(..).name(..)`. The upload form shows real upload progress.',
        laravel: ['UploadedFile', 'Storage disks', 'storage::download'],
        inertia: ['File uploads', 'progress'],
        docs: [rust('filesystem'), rust('requests'), inertia('the-basics/file-uploads', 'file uploads')],
        refs: [
            { path: 'src/http/handlers/task_attachments.rs', anchor: 'pub struct NewAttachment' },
            { path: 'src/http/handlers/task_attachments.rs', anchor: 'pub async fn show(' },
        ],
    },
    {
        id: 'tasks.checklist',
        title: 'Checklist: validating a list',
        area: 'Tasks',
        page: '/tasks',
        summary:
            'The checklist sends its whole list on every change. `Vec<ChecklistEntry>` validates each item with that struct’s rules and reports errors by position, such as `items.2.title`, so the message appears under the right row. `max_items` limits the list itself. The handler replaces the rows in one transaction, and the result shows before the server answers.',
        laravel: ['Nested #[laravel::input]', 'max_items', 'create_many', 'db::transaction'],
        inertia: ['Optimistic updates', 'Error bags', 'Live props'],
        docs: [rust('validation', 'validating-lists'), rust('validation', 'nested-objects')],
        refs: [
            { path: 'src/http/handlers/task_checklists.rs', anchor: 'pub struct Checklist {' },
            { path: 'src/http/handlers/task_checklists.rs', anchor: 'pub async fn update(' },
            { path: 'resources/js/components/tasks/Checklist.tsx', anchor: 'const save =', lines: 14 },
        ],
    },
    {
        id: 'tasks.upload-rule',
        title: 'A custom validation rule',
        area: 'Tasks',
        page: '/tasks',
        summary:
            'The built-in `mimes` rule reads a file’s format from its bytes, so it can never accept plain text. `AttachmentFile` implements `ValidationRule`: known binary formats go by their bytes, and text goes by its name plus a check that the bytes really are UTF-8. A custom rule needs no registration and can run async work.',
        laravel: ['ValidationRule', 'Field::reject', 'UploadedFile::extension'],
        inertia: [],
        docs: [rust('validation', 'custom-rules')],
        refs: [
            { path: 'src/support/rules.rs', anchor: 'impl ValidationRule for AttachmentFile' },
            { path: 'src/http/handlers/task_attachments.rs', anchor: 'pub struct NewAttachment' },
            { path: 'tests/tasks.rs', anchor: 'async fn attachments_may_be_text' },
        ],
    },
    {
        id: 'tasks.scanner',
        title: 'A service you can swap',
        area: 'Tasks',
        page: '/tasks',
        summary:
            'Uploads go through `Inject<dyn FileScanner>`: the handler knows the contract, not the implementation. `#[singleton(as = dyn FileScanner)]` registers one that looks for the standard antivirus test string; moving to a real antivirus server means writing another and registering that. Tests use `swap_as` to put in one that rejects everything. Deleting a file removes its row first, then `task::background` clears the disk after the response.',
        laravel: ['Trait contracts', 'Inject<dyn Trait>', 'swap_as', 'task::background'],
        inertia: [],
        docs: [
            rust('container', 'trait-contracts'),
            rust('testing', 'swapping-services'),
            rust('tasks', 'managed-background-work'),
        ],
        refs: [
            { path: 'src/services/file_scanner.rs', anchor: 'pub trait FileScanner' },
            { path: 'src/services/file_scanner.rs', anchor: 'async fn signature_scanner(' },
            { path: 'src/http/handlers/task_attachments.rs', anchor: 'pub async fn destroy(' },
            { path: 'tests/tasks.rs', anchor: 'async fn a_file_the_scanner_rejects' },
        ],
    },
    {
        id: 'tasks.complete',
        title: 'Completing a task fires a signed webhook',
        area: 'Tasks',
        summary:
            "Completion is a sub-resource (`POST/DELETE /tasks/{task}/completion`). It dispatches `TaskCompleted`; a queued listener enqueues `DeliverWebhook` on the `webhooks` queue with up to 5 errors and stepped backoff. The job signs the body with HMAC-SHA256 and the project's encrypted secret, and uses the HTTP client with a timeout from a typed config section.",
        laravel: ['Events', 'Queued listeners', 'HTTP client', 'Job retries/backoff', 'Config sections'],
        inertia: ['<Link method="post">'],
        docs: [rust('http-client'), rust('queues'), rust('configuration')],
        refs: [
            { path: 'src/http/handlers/task_completions.rs', anchor: 'pub async fn store(' },
            { path: 'src/jobs/deliver_webhook.rs', anchor: 'impl DeliverWebhook {' },
            { path: 'src/jobs/deliver_webhook.rs', anchor: 'fn sign(' },
            { path: 'src/config/services.rs', anchor: 'pub struct Webhooks' },
        ],
    },

    // ─── Inbox & search ──────────────────────────────────────────────────────
    {
        id: 'inbox.scroll',
        title: 'Infinite scroll with cursor pagination',
        area: 'Inbox & search',
        page: '/notifications',
        summary:
            '`inertia::scroll_with` wraps a `cursor_paginate(15)` query. `<InfiniteScroll data="items">` fetches the next cursor as you near the bottom and *merges* the new items into the list.',
        laravel: ['cursor_paginate', 'inertia::scroll_with'],
        inertia: ['<InfiniteScroll>', 'Merge props'],
        docs: [rust('pagination', 'infinite-scroll'), inertia('data-props/infinite-scroll', 'infinite scroll')],
        refs: [
            { path: 'src/http/handlers/notifications.rs', anchor: 'pub async fn index(' },
            { path: 'resources/js/pages/Notifications/Index.tsx', anchor: '<InfiniteScroll', lines: 6 },
        ],
    },
    {
        id: 'inbox.channel',
        title: 'A custom notification channel',
        area: 'Inbox & search',
        page: '/notifications',
        summary:
            '`#[notification::channel(name = "inbox")]` defines a channel next to mail. `Receives<Inbox> for User` says how to route to a user, and notifications opt in with an `inbox()` method. `DueSoonNotice::channels` picks channels per user (mail only if they enabled the digest).',
        laravel: ['Custom notification channels', 'Receives<T>', 'Selected channels'],
        inertia: [],
        docs: [rust('notifications')],
        refs: [
            { path: 'src/notifications.rs', anchor: 'impl Receives<Inbox> for User' },
            { path: 'src/notifications.rs', anchor: 'fn channels(&self, user: &User' },
        ],
    },
    {
        id: 'inbox.read',
        title: 'Mark all read: a bulk update',
        area: 'Inbox & search',
        page: '/notifications',
        summary:
            '`update!(InboxItem::query().filter(..) { read_at: now })` updates many rows in one statement, then dispatches `InboxUpdated` so the live badge drops to zero in every tab.',
        laravel: ['Bulk update!', 'Broadcast events'],
        inertia: ['<Link method="post">', 'Live props'],
        docs: [rust('models')],
        refs: [{ path: 'src/http/handlers/read_notifications.rs', anchor: 'pub async fn store(' }],
    },
    {
        id: 'search.index',
        title: 'Global search',
        area: 'Inbox & search',
        page: '/search',
        summary:
            'Task search goes through the configured search engine (`SEARCH_ENGINE=database` locally) and is scoped to your projects with a filterable attribute. Projects use a plain `contains` query.',
        laravel: ['Search engine', 'Searchable models'],
        inertia: ['useRemember', 'router.get'],
        docs: [rust('search')],
        refs: [{ path: 'src/http/handlers/search.rs', anchor: 'pub async fn index(' }],
    },

    // ─── Profile ─────────────────────────────────────────────────────────────
    {
        id: 'profile.update',
        title: 'Profile + avatar upload',
        area: 'Profile',
        page: '/profile',
        summary:
            'Four forms share one page, each with its own error bag (`profile`, `password`, `sessions`, `delete`). The avatar goes to the **public** disk with `store_as(..).disk("public")`; changing your email resets verification and sends a new link. `unique(User::email, ignore = user)` lets you keep your own address.',
        laravel: ['Error bags', 'UploadedFile.store_as', 'Public disk', 'unique ignore'],
        inertia: ['Multiple <Form errorBag>', 'forceFormData'],
        docs: [rust('validation'), rust('filesystem')],
        refs: [
            { path: 'src/http/handlers/profile.rs', anchor: 'pub struct UpdateProfile' },
            { path: 'src/http/handlers/profile.rs', anchor: 'pub async fn update(' },
        ],
    },
    {
        id: 'profile.security',
        title: 'Password & other sessions',
        area: 'Profile',
        page: '/profile',
        summary:
            '`current_password` checks the password you typed against the stored hash. `auth.update_password` rehashes it, which signs out every other session and remember-me cookie.',
        laravel: ['current_password rule', 'auth.update_password', 'Hashing'],
        inertia: ['<Form resetOnSuccess>'],
        docs: [rust('authentication'), rust('hashing')],
        refs: [
            { path: 'src/http/handlers/password.rs', anchor: 'pub struct UpdatePassword' },
            { path: 'src/http/handlers/other_sessions.rs', anchor: 'pub async fn destroy(' },
        ],
    },
    {
        id: 'profile.api',
        title: 'Personal API token + custom guard',
        area: 'Profile',
        page: '/profile',
        summary:
            'Issuing a token flashes the plain value **once** (`inertia::flash("api_token", ..)`) and stores only a SHA-256 hash. `ApiTokens` is a `#[singleton]` that implements `RequestGuard`, so `/api/*` routes authenticate with `Authenticate::via::<ApiTokens>()` and a bearer token.',
        laravel: ['Custom RequestGuard', '#[singleton] services', 'API routes', 'Throttle'],
        inertia: ['Flash data'],
        docs: [rust('authentication'), rust('container')],
        refs: [
            { path: 'src/services/api_tokens.rs', anchor: 'impl RequestGuard for ApiTokens' },
            { path: 'src/routes/api.rs', anchor: 'pub fn routes' },
        ],
    },

    // ─── Admin ───────────────────────────────────────────────────────────────
    {
        id: 'admin.features',
        title: 'Flipping feature flags',
        area: 'Admin',
        page: '/admin/features',
        summary:
            'Flags are looked up by stored name with `feature::find`, then activated for the current user or for everyone. The admin area is protected by a custom `ensure_admin` middleware that answers non-admins with a 404.',
        laravel: ['feature::find', 'Scoped flags', 'Custom middleware'],
        inertia: ['<Form> per row'],
        docs: [rust('feature-flags'), rust('middleware')],
        refs: [
            { path: 'src/http/handlers/admin/features.rs', anchor: 'pub async fn update(' },
            { path: 'src/http/middleware/mod.rs', anchor: 'pub async fn ensure_admin' },
        ],
    },
    {
        id: 'admin.users',
        title: 'Paginated users with counts',
        area: 'Admin',
        page: '/admin/users',
        summary:
            'Users are paginated 10 per page with `with_count((User::projects, User::assigned_tasks))` and `on_each_side(1)` to keep the page list compact.',
        laravel: ['paginate', 'with_count', 'on_each_side'],
        inertia: ['Pagination', 'router.get'],
        docs: [rust('pagination')],
        refs: [{ path: 'src/http/handlers/admin/users.rs', anchor: 'pub async fn index(' }],
    },

    // ─── Reports ─────────────────────────────────────────────────────────────
    {
        id: 'reports.leaderboard',
        title: 'Leaderboard: joins, group_by, having and rank()',
        area: 'Reports',
        page: '/reports',
        summary:
            'Tasks join their assignees and group by person. `count(case when ..)` counts completed and open tasks in one pass, `having` keeps people who finished something, and `rank() over` numbers the groups, so ties share a place. `db::raw!` binds `{since}` as a parameter.',
        laravel: ['join', 'group_by & having', 'db::raw!', 'db::expr', 'Window functions'],
        inertia: [],
        docs: [
            rust('queries', 'joins'),
            rust('queries', 'ordering-grouping-limit-and-offset'),
            rust('queries', 'raw-expressions'),
        ],
        refs: [
            { path: 'src/reports.rs', anchor: 'pub async fn leaderboard' },
            { path: 'tests/reports.rs', anchor: 'async fn the_leaderboard_ranks', note: 'Ties share a position.' },
        ],
    },
    {
        id: 'reports.throughput',
        title: 'Throughput: a derived table with a running total',
        area: 'Reports',
        page: '/reports',
        summary:
            'The inner query counts completed tasks per date. `db::sub` makes it a derived table, and the outer query adds `sum(..) over (order by day)`. Quiet days have no row in SQL, so Rust fills them in.',
        laravel: ['db::sub', 'col().date()', 'Window functions', 'Custom rows (db::FromRow)'],
        inertia: ['Deferred props', 'Prop groups'],
        docs: [rust('queries', 'joins'), rust('queries', 'dates'), rust('queries', 'raw-expressions')],
        refs: [
            { path: 'src/reports.rs', anchor: 'pub async fn throughput' },
            { path: 'src/reports.rs', anchor: 'pub async fn daily_throughput' },
            { path: 'resources/js/components/Charts.tsx', anchor: 'export function BarChart' },
        ],
    },
    {
        id: 'reports.cte',
        title: 'Workload: a recursive CTE in raw SQL',
        area: 'Reports',
        page: '/reports',
        summary:
            "The query builder has no CTE methods (PHP's has none either), so this is `db::query!`. A recursive CTE generates the days and two more name the steps. Every `{variable}` is bound as a parameter, and `select_as` maps the rows to a struct. The date arithmetic is SQLite-only.",
        laravel: ['db::query!', 'Recursive CTE', 'db::FromRow'],
        inertia: ['Deferred props'],
        docs: [rust('database', 'raw-queries')],
        refs: [
            { path: 'src/reports.rs', anchor: 'pub async fn workload' },
            { path: 'tests/reports.rs', anchor: 'async fn workload_counts_open_tasks' },
        ],
    },
    {
        id: 'reports.activity',
        title: 'Latest activity: a union inside a grouped subquery',
        area: 'Reports',
        page: '/reports',
        summary:
            'An activity belongs to a project directly or through a task. `union_all` collects both kinds, a grouped subquery keeps the newest ID per project, and left joins bring in the activity and its user without dropping projects that have none.',
        laravel: ['db::union_all', 'db::sub', 'left_join', 'Subqueries in is_in'],
        inertia: [],
        docs: [rust('queries', 'unions'), rust('queries', 'joins'), rust('queries', 'subqueries-and-exists')],
        refs: [{ path: 'src/reports.rs', anchor: 'pub async fn latest_activity' }],
    },
    {
        id: 'reports.attention',
        title: 'Needs attention: one base query, two branches',
        area: 'Reports',
        page: '/reports',
        summary:
            'A query is a value, so one base is cloned into an overdue branch and a stale branch, each with a literal `reason` column. `union_all` combines them, and the order and limit apply to the combined rows.',
        laravel: ['db::union_all', 'Cloned queries', 'Combined conditions'],
        inertia: [],
        docs: [rust('queries', 'unions'), rust('queries', 'combining-conditions')],
        refs: [{ path: 'src/reports.rs', anchor: 'pub async fn needs_attention' }],
    },
    {
        id: 'reports.trend',
        title: 'Trend: nightly upserted snapshots',
        area: 'Reports',
        page: '/reports',
        summary:
            '`SnapshotProjects` runs every night. It counts each active project with a grouped left join and upserts on `(project_id, day)`, so a rerun refreshes the row. The chart sums the snapshots per day.',
        laravel: ['upsert', 'left_join', 'Scheduled jobs', 'Unique indexes'],
        inertia: [],
        docs: [rust('queries', 'upserts'), rust('scheduling')],
        refs: [
            { path: 'src/jobs/snapshot_projects.rs', anchor: 'impl SnapshotProjects' },
            { path: 'src/jobs/snapshot_projects.rs', anchor: 'async fn upsert' },
            { path: 'src/reports.rs', anchor: 'pub async fn trend' },
            {
                path: 'database/migrations/2026_12_02_000000_create_project_snapshots_table.rs',
                anchor: 'pub async fn migrate',
            },
        ],
    },
    {
        id: 'reports.subqueries',
        title: 'Scoping by subquery, and one query instead of several',
        area: 'Reports',
        page: '/reports',
        summary:
            '`select_column` narrows a model query to one column, so your project IDs run as a subquery instead of a separate round trip. The dashboard counts every status with one `group_by`, and project stats read three counts from one row.',
        laravel: ['select_column', 'Subqueries in is_in', 'Conditional aggregates', 'Tuple rows'],
        inertia: [],
        docs: [rust('models', 'comparing-with-subqueries'), rust('queries', 'subqueries-and-exists')],
        refs: [
            { path: 'src/http/handlers/reports.rs', anchor: 'pub async fn index' },
            { path: 'src/http/handlers/dashboard.rs', anchor: 'async fn insights_for' },
            { path: 'src/actions/project_stats.rs', anchor: 'async fn compute(' },
        ],
    },
    {
        id: 'reports.transactions',
        title: 'Transactions and streaming',
        area: 'Reports',
        page: '/reports',
        summary:
            'Creating a project writes three rows inside `db::transaction`, so a failure leaves none of them. The CSV export reads tasks with `lazy_by_id`, 500 at a time, and still eager-loads each page.',
        laravel: ['db::transaction', 'lazy_by_id'],
        inertia: [],
        docs: [rust('database', 'transactions'), rust('models', 'chunking-and-streaming')],
        refs: [
            { path: 'src/http/handlers/projects.rs', anchor: 'pub async fn store' },
            { path: 'src/jobs/export_project.rs', anchor: 'async fn csv(' },
            { path: 'tests/projects.rs', anchor: 'async fn a_failed_membership_rolls' },
        ],
    },

    // ─── Behind the scenes ───────────────────────────────────────────────────
    {
        id: 'bg.schedule',
        title: 'Scheduled tasks',
        area: 'Behind the scenes',
        summary:
            'The scheduler runs a job daily (`on_one_runner` so only one server does it), app commands hourly, and framework housekeeping (workflow recovery, pruning). Run it with `cargo run -- schedule:work`.',
        laravel: ['#[schedule::tasks]', 'on_one_runner', 'without_overlapping'],
        inertia: [],
        docs: [rust('scheduling')],
        refs: [{ path: 'src/console/mod.rs', anchor: 'fn schedule(' }],
    },
    {
        id: 'bg.batch',
        title: 'Due reminders as a job batch',
        area: 'Behind the scenes',
        summary:
            '`SendDueReminders` fans out one `RemindAssignee` job per person into a batch with `allow_failures`, and a `#[callback]` function runs when the batch finishes.',
        laravel: ['Job batches', '#[callback]', 'Notifications'],
        inertia: [],
        docs: [rust('queues')],
        refs: [
            { path: 'src/jobs/send_due_reminders.rs', anchor: 'impl SendDueReminders {' },
            { path: 'src/jobs/send_due_reminders.rs', anchor: 'pub async fn due_reminders_finished' },
        ],
    },
    {
        id: 'bg.commands',
        title: 'Console commands',
        area: 'Behind the scenes',
        summary:
            '`#[command]` functions get typed arguments and a `Console` for tables, prompts with autocomplete, and confirmations. Try `cargo run -- tasks:overdue`, `users:promote`, or `api-tokens:issue`.',
        laravel: ['#[command]', 'Console tables & prompts'],
        inertia: [],
        docs: [rust('console')],
        refs: [
            { path: 'src/console/overdue_tasks.rs', anchor: 'pub async fn overdue_tasks(' },
            { path: 'src/console/promote_user.rs', anchor: 'pub async fn promote_user(' },
        ],
    },
    {
        id: 'bg.tracing',
        title: 'Custom spans',
        area: 'Behind the scenes',
        summary:
            'Every request, query, job and HTTP call already has a tracing span. `#[tracing::instrument]` adds one around a function and `.instrument(info_span!(…))` around a single future, so a trace shows which part of the code a query belongs to. `skip_all` keeps arguments out of it. Exporting traces needs the `opentelemetry` feature and a collector, which this app leaves off.',
        laravel: ['#[tracing::instrument]', 'Instrument', 'info_span!'],
        inertia: [],
        docs: [rust('tracing')],
        refs: [
            { path: 'src/services/file_scanner.rs', anchor: 'impl FileScanner for SignatureScanner' },
            { path: 'src/jobs/export_project.rs', anchor: 'tracing::info_span!', lines: 2 },
            { path: 'src/actions/project_stats.rs', anchor: 'async fn compute(' },
        ],
    },
    {
        id: 'bg.mail',
        title: 'Mailables & templates',
        area: 'Behind the scenes',
        summary:
            "`#[derive(Mailable)]` structs are rendered with MiniJinja templates in `resources/views/mail`, which extend the framework's `laravel::mail.message` layout. In debug mode you can preview them at `/mail-preview/welcome`.",
        laravel: ['Mailables', 'Templates', 'Debug-only routes'],
        inertia: [],
        docs: [rust('mail'), rust('templates')],
        refs: [
            { path: 'src/mail.rs', anchor: 'pub struct TaskAssignedEmail' },
            { path: 'resources/views/mail/task-assigned-email.html', anchor: '{%', lines: 20 },
        ],
    },
    {
        id: 'data.schema',
        title: 'Migrations, factories & seeders',
        area: 'Behind the scenes',
        summary:
            'Forward-only Rust migrations build the schema. Factories (kept in the model file) generate fake data with states like `.done()` or `.overdue()`, and the seeder builds a realistic workspace with `#[seeder(default, without_events)]`.',
        laravel: ['Migrations', 'Schema builder', 'Factories & states', 'Seeders'],
        inertia: [],
        docs: [rust('migrations'), rust('factories'), rust('seeding')],
        refs: [
            { path: 'database/migrations/2026_12_01_000001_create_projects_table.rs', anchor: 'pub async fn migrate' },
            { path: 'src/models/task.rs', anchor: 'impl TaskFactory {' },
            { path: 'database/seeders/mod.rs', anchor: 'pub async fn database()', lines: 30 },
        ],
    },
    {
        id: 'data.tests',
        title: 'Feature tests',
        area: 'Behind the scenes',
        summary:
            'Tests boot the real app with `#[laravel::test]`, act as a user, hit routes, and assert on the Inertia component and props, with subsystems such as queues, mail, notifications and events faked.',
        laravel: ['#[laravel::test]', 'Fakes', 'Inertia assertions'],
        inertia: ['Testing pages'],
        docs: [rust('testing'), rust('inertia', 'testing-pages')],
        refs: [
            { path: 'tests/projects.rs', anchor: '#[laravel::test]', lines: 30 },
            {
                path: 'tests/workflows.rs',
                anchor: 'async fn an_unanswered_review_reminds_the_assignee',
                note: 'A durable workflow: travel past the timeout, then advance the run.',
            },
            {
                path: 'tests/jobs.rs',
                anchor: 'async fn due_reminders_batch_one_job_per_assignee',
                note: 'A job run directly, with the queue faked to inspect the batch it dispatches.',
            },
            { path: 'tests/console.rs', anchor: 'async fn overdue_tasks_are_listed', note: 'A console command.' },
        ],
    },
];

export const topicById = new Map(topics.map((topic) => [topic.id, topic]));

/** Rows for the feature matrix on /learn. */
export interface FeatureRow {
    feature: string;
    side: 'Laravel' | 'Inertia';
    category: string;
    how: string;
    topics: string[];
}

export const featureMatrix: FeatureRow[] = [
    // Laravel: HTTP
    {
        side: 'Laravel',
        category: 'HTTP',
        feature: 'Routing, groups & prefixes',
        how: 'Guest/account/app/admin route groups, resource! routes, fallback 404',
        topics: ['public.about', 'auth.verify'],
    },
    {
        side: 'Laravel',
        category: 'HTTP',
        feature: 'route.inertia & redirects',
        how: '/about and /learn render without a handler; /docs → /learn',
        topics: ['public.about'],
    },
    {
        side: 'Laravel',
        category: 'HTTP',
        feature: 'Resource handlers & sub-resources',
        how: 'projects, tasks, plus archive/completion/review/copy/like/export sub-resources',
        topics: ['projects.archive', 'tasks.complete'],
    },
    {
        side: 'Laravel',
        category: 'HTTP',
        feature: 'Middleware (built-in & custom)',
        how: 'Authenticate, RequireVerifiedEmail, Throttle, CacheHeaders, ensure_admin, server timing',
        topics: ['admin.features', 'auth.verify'],
    },
    {
        side: 'Laravel',
        category: 'HTTP',
        feature: 'Rate limiting',
        how: 'Login attempts via rate_limit::check/hit/clear; Throttle on forms & API',
        topics: ['auth.login'],
    },
    {
        side: 'Laravel',
        category: 'HTTP',
        feature: 'Head metadata',
        how: 'Defaults, per-route and per-request titles/descriptions/robots',
        topics: ['public.head'],
    },
    {
        side: 'Laravel',
        category: 'HTTP',
        feature: 'Error handling',
        how: 'ProjectArchived → 423 page, TooManyAttempts page, 419 → redirect back',
        topics: ['projects.edit'],
    },
    {
        side: 'Laravel',
        category: 'HTTP',
        feature: 'JSON API',
        how: '/api/me, /api/tasks (Paginator JSON), POST completion → 201',
        topics: ['profile.api'],
    },
    {
        side: 'Laravel',
        category: 'HTTP',
        feature: 'Event streams & streamed JSON',
        how: 'Export progress as server-sent events; tasks as a JsonStream',
        topics: ['projects.streams'],
    },
    // Laravel: Validation
    {
        side: 'Laravel',
        category: 'Validation',
        feature: '#[laravel::input] & fills',
        how: 'Validated bodies spread into create!/update!',
        topics: ['projects.create', 'projects.new-task'],
    },
    {
        side: 'Laravel',
        category: 'Validation',
        feature: '#[laravel::query]',
        how: 'Typed, validated query-string filters',
        topics: ['projects.index', 'tasks.index'],
    },
    {
        side: 'Laravel',
        category: 'Validation',
        feature: 'Sometimes<T>',
        how: 'PATCH bodies that only touch present fields',
        topics: ['tasks.edit', 'layout.learning'],
    },
    {
        side: 'Laravel',
        category: 'Validation',
        feature: 'Authorization in inputs',
        how: 'authorize(Policy::x, route("param")) on inputs',
        topics: ['projects.edit', 'projects.new-task'],
    },
    {
        side: 'Laravel',
        category: 'Validation',
        feature: 'Error bags',
        how: 'task/invite/comment/checklist/review/attachment/profile/password/sessions/delete',
        topics: ['projects.new-task', 'profile.update'],
    },
    {
        side: 'Laravel',
        category: 'Validation',
        feature: 'invalid! & custom messages',
        how: 'Cross-field rules after validation',
        topics: ['projects.members', 'projects.new-task'],
    },
    {
        side: 'Laravel',
        category: 'Validation',
        feature: 'Custom rules',
        how: 'AttachmentFile accepts text files that mimes can’t detect',
        topics: ['tasks.upload-rule'],
    },
    {
        side: 'Laravel',
        category: 'Validation',
        feature: 'Nested objects & lists',
        how: 'The checklist validates every item, with errors by position',
        topics: ['tasks.checklist'],
    },
    // Laravel: Auth
    {
        side: 'Laravel',
        category: 'Auth',
        feature: 'Session guard & auth pages',
        how: 'Login, logout, register, remember me',
        topics: ['auth.login', 'auth.register'],
    },
    {
        side: 'Laravel',
        category: 'Auth',
        feature: 'Password reset & verification',
        how: 'Passwords broker, signed verification links',
        topics: ['auth.passwords', 'auth.verify'],
    },
    {
        side: 'Laravel',
        category: 'Auth',
        feature: 'Policies',
        how: 'ProjectPolicy, TaskPolicy, CommentPolicy with before & deny_as_not_found',
        topics: ['projects.policy'],
    },
    {
        side: 'Laravel',
        category: 'Auth',
        feature: 'Custom request guard',
        how: 'Bearer API tokens via ApiTokens',
        topics: ['profile.api'],
    },
    // Laravel: Data
    {
        side: 'Laravel',
        category: 'Data',
        feature: 'Models, hooks & route keys',
        how: 'Project slug hook, route_key = "slug"',
        topics: ['projects.create'],
    },
    {
        side: 'Laravel',
        category: 'Data',
        feature: 'Relationships',
        how: 'belongs_to, has_many (+filter), latest_of_many, belongs_to_many + join_row, morph_to/morph_many',
        topics: ['projects.index', 'dashboard.activity', 'projects.members'],
    },
    {
        side: 'Laravel',
        category: 'Data',
        feature: 'Typed queries & conditions',
        how: 'Task::open(), overdue(), with_count, exists_where',
        topics: ['dashboard.stats'],
    },
    {
        side: 'Laravel',
        category: 'Data',
        feature: 'Joins, grouping & window functions',
        how: 'join, left_join, group_by, having, rank() and running totals with db::raw!',
        topics: ['reports.leaderboard', 'reports.throughput'],
    },
    {
        side: 'Laravel',
        category: 'Data',
        feature: 'Subqueries, derived tables & unions',
        how: 'select_column in is_in, db::sub, union_all',
        topics: ['reports.activity', 'reports.attention', 'reports.subqueries'],
    },
    {
        side: 'Laravel',
        category: 'Data',
        feature: 'Raw SQL & CTEs',
        how: 'db::query! with a recursive CTE',
        topics: ['reports.cte'],
    },
    {
        side: 'Laravel',
        category: 'Data',
        feature: 'Upserts',
        how: 'Nightly project snapshots',
        topics: ['reports.trend'],
    },
    {
        side: 'Laravel',
        category: 'Data',
        feature: 'Transactions & streaming',
        how: 'db::transaction, transaction_with_attempts, lazy_by_id, cursor',
        topics: ['reports.transactions'],
    },
    {
        side: 'Laravel',
        category: 'Data',
        feature: 'Pagination',
        how: 'paginate + appends, cursor_paginate',
        topics: ['tasks.index', 'inbox.scroll', 'admin.users'],
    },
    {
        side: 'Laravel',
        category: 'Data',
        feature: 'JSON & encrypted columns, enums',
        how: 'Preferences (db::Json), webhook secret (Encrypted), TaskStatus (Enum)',
        topics: ['layout.learning', 'projects.edit'],
    },
    {
        side: 'Laravel',
        category: 'Data',
        feature: 'Search',
        how: '#[model(searchable)] Task with weights & filterable attributes',
        topics: ['tasks.index', 'search.index'],
    },
    {
        side: 'Laravel',
        category: 'Data',
        feature: 'Migrations, factories, seeders',
        how: 'Schema, states, realistic seed data',
        topics: ['data.schema'],
    },
    {
        side: 'Laravel',
        category: 'Data',
        feature: 'Cache & locks',
        how: 'remember, flexible and put (stats), forget, lock (exports)',
        topics: ['dashboard.stats', 'projects.stats', 'projects.export'],
    },
    {
        side: 'Laravel',
        category: 'Data',
        feature: 'Storage',
        how: 'Private attachments, public avatars, CSV exports',
        topics: ['tasks.attachments', 'profile.update', 'projects.export'],
    },
    {
        side: 'Laravel',
        category: 'Data',
        feature: 'first_or_create, counters, replicate & row locks',
        how: 'Comment likes and duplicating a task',
        topics: ['tasks.likes', 'tasks.copy'],
    },
    // Laravel: Async
    {
        side: 'Laravel',
        category: 'Async',
        feature: 'Events & model events',
        how: 'Created/Updated/Deleted<Task>, Updated<Project>, TaskAssigned, TaskCompleted',
        topics: ['events.flow', 'events.actor', 'tasks.complete'],
    },
    {
        side: 'Laravel',
        category: 'Async',
        feature: 'Listeners (sync & queued)',
        how: 'Activity log, broadcasts, notifications, webhooks',
        topics: ['projects.new-task', 'tasks.complete'],
    },
    {
        side: 'Laravel',
        category: 'Async',
        feature: 'Queued jobs',
        how: 'Queues, tries, backoff, timeout, failed() hooks',
        topics: ['projects.export', 'tasks.complete'],
    },
    {
        side: 'Laravel',
        category: 'Async',
        feature: 'Debounced jobs & batches',
        how: 'RefreshProjectStats debounce; due-reminder batch with callback',
        topics: ['projects.stats', 'bg.batch'],
    },
    {
        side: 'Laravel',
        category: 'Async',
        feature: 'Durable workflows',
        how: 'Onboarding (sleep); review with parallel steps, an inbox of votes, resume and webhook URLs',
        topics: ['tasks.review', 'auth.register'],
    },
    {
        side: 'Laravel',
        category: 'Async',
        feature: 'Scheduling',
        how: 'Daily reminders, hourly overdue sweep, housekeeping',
        topics: ['bg.schedule'],
    },
    {
        side: 'Laravel',
        category: 'Async',
        feature: 'Concurrency helpers',
        how: 'task::try_join! for queries and workflow steps',
        topics: ['dashboard.stats', 'dashboard.insights'],
    },
    {
        side: 'Laravel',
        category: 'Async',
        feature: 'HTTP client',
        how: 'Signed webhook delivery with timeout',
        topics: ['tasks.complete'],
    },
    {
        side: 'Laravel',
        category: 'Async',
        feature: 'Job chains & job middleware',
        how: 'Export chain with a catch callback; overlap lock and webhook rate limit',
        topics: ['projects.export', 'tasks.complete'],
    },
    // Laravel: Messaging
    {
        side: 'Laravel',
        category: 'Messaging',
        feature: 'Mail',
        how: 'Mailables + MiniJinja views + attachments',
        topics: ['bg.mail', 'projects.export'],
    },
    {
        side: 'Laravel',
        category: 'Messaging',
        feature: 'Notifications',
        how: 'Mail + custom Inbox channel, per-user channel selection',
        topics: ['inbox.channel', 'projects.new-task'],
    },
    {
        side: 'Laravel',
        category: 'Messaging',
        feature: 'Broadcasting & Reverb',
        how: 'Private channels, presence channel, client whispers',
        topics: ['layout.unread', 'projects.presence', 'tasks.comments'],
    },
    // Laravel: Platform
    {
        side: 'Laravel',
        category: 'Platform',
        feature: 'Feature flags & lottery',
        how: 'kanban_board (lottery), dashboard_insights, maintenance_banner',
        topics: ['projects.board', 'dashboard.insights', 'admin.features'],
    },
    {
        side: 'Laravel',
        category: 'Platform',
        feature: 'Configuration sections',
        how: 'Webhooks { timeout, user_agent } from .env',
        topics: ['tasks.complete'],
    },
    {
        side: 'Laravel',
        category: 'Platform',
        feature: 'Service container',
        how: 'PasswordRule instance, #[singleton] ApiTokens',
        topics: ['app.bootstrap', 'profile.api'],
    },
    {
        side: 'Laravel',
        category: 'Platform',
        feature: 'Console commands',
        how: 'tasks:overdue, users:promote, api-tokens:issue',
        topics: ['bg.commands'],
    },
    {
        side: 'Laravel',
        category: 'Platform',
        feature: 'Testing',
        how: 'HTTP feature tests with fakes & Inertia assertions; workflows, jobs and commands tested directly',
        topics: ['data.tests'],
    },
    {
        side: 'Laravel',
        category: 'Platform',
        feature: 'Swappable services & background tasks',
        how: 'dyn FileScanner with swap_as in tests; file cleanup after the response',
        topics: ['tasks.scanner'],
    },
    {
        side: 'Laravel',
        category: 'Platform',
        feature: 'Tracing spans',
        how: 'Spans around stats, exports and file scans',
        topics: ['bg.tracing'],
    },
    // Inertia
    {
        side: 'Inertia',
        category: 'Pages',
        feature: 'Default & persistent layouts',
        how: 'App/guest layouts chosen in createInertiaApp; layout state survives navigation',
        topics: ['app.bootstrap', 'layout.shared'],
    },
    {
        side: 'Inertia',
        category: 'Pages',
        feature: '<Link> & prefetch',
        how: 'Links prefetch on hover, tagged by the data they show; usePrefetch on Reports',
        topics: ['layout.nav', 'ui.async'],
    },
    {
        side: 'Inertia',
        category: 'Visits',
        feature: 'Instant visits',
        how: 'Task rows open the task page with what they already know',
        topics: ['ui.instant'],
    },
    {
        side: 'Inertia',
        category: 'Pages',
        feature: 'Server-driven <head>',
        how: 'serverHead: true swaps Rust-built titles/meta',
        topics: ['public.head'],
    },
    {
        side: 'Inertia',
        category: 'Pages',
        feature: 'Error pages',
        how: 'Error.tsx, Errors/ProjectArchived, Errors/TooManyAttempts',
        topics: ['projects.edit'],
    },
    {
        side: 'Inertia',
        category: 'Pages',
        feature: 'Server-side rendering & <WhenMounted>',
        how: 'Every first load is server-rendered; presence, local times and window.location render after hydration',
        topics: ['app.ssr', 'app.stability'],
    },
    {
        side: 'Inertia',
        category: 'Data',
        feature: 'Shared data',
        how: 'auth, features, status, unread, recent_projects',
        topics: ['layout.shared'],
    },
    {
        side: 'Inertia',
        category: 'Data',
        feature: 'Flash data',
        how: 'toast and one-time api_token',
        topics: ['layout.flash', 'profile.api'],
    },
    {
        side: 'Inertia',
        category: 'Data',
        feature: 'Lazy & optional props',
        how: 'tasks, members, pulse (lazy); project activity (optional)',
        topics: ['projects.tasks', 'projects.activity'],
    },
    {
        side: 'Inertia',
        category: 'Data',
        feature: 'Deferred props & groups',
        how: 'Dashboard feed & insights (rescue), project stats',
        topics: ['dashboard.activity', 'dashboard.insights', 'projects.stats'],
    },
    {
        side: 'Inertia',
        category: 'Data',
        feature: 'Once props',
        how: 'Dashboard tips cached for a day',
        topics: ['dashboard.tips'],
    },
    {
        side: 'Inertia',
        category: 'Data',
        feature: '<WhenVisible>',
        how: 'Project activity loads on scroll',
        topics: ['projects.activity'],
    },
    {
        side: 'Inertia',
        category: 'Data',
        feature: '<InfiniteScroll> & merge',
        how: 'Inbox with cursor pagination; comments with match_on, prepend and reset',
        topics: ['inbox.scroll', 'tasks.comments'],
    },
    {
        side: 'Inertia',
        category: 'Data',
        feature: 'Polling',
        how: 'Dashboard pulse every 5s, only: ["pulse"]',
        topics: ['dashboard.pulse'],
    },
    {
        side: 'Inertia',
        category: 'Data',
        feature: 'Live props (real-time)',
        how: 'Unread badge, project tasks, board, task details; project stats arrive inside the broadcast',
        topics: ['layout.unread', 'projects.tasks'],
    },
    {
        side: 'Inertia',
        category: 'Forms',
        feature: '<Form> component',
        how: 'Login, register, invite, review, upload and profile forms; useFormContext parts',
        topics: ['auth.login', 'ui.form-parts'],
    },
    {
        side: 'Inertia',
        category: 'Forms',
        feature: 'useForm',
        how: 'Inline task editor with dirty tracking & transform',
        topics: ['tasks.edit'],
    },
    {
        side: 'Inertia',
        category: 'Forms',
        feature: 'Error bags',
        how: 'Several forms per page without colliding errors',
        topics: ['projects.new-task', 'profile.update'],
    },
    {
        side: 'Inertia',
        category: 'Forms',
        feature: 'File uploads & progress',
        how: 'Attachments (with Cancel) and avatars',
        topics: ['tasks.attachments', 'profile.update', 'ui.form-parts'],
    },
    {
        side: 'Inertia',
        category: 'Forms',
        feature: 'Optimistic updates',
        how: 'Task table, board, comments, likes, checklist, members, new projects, feature flags and the Learning-mode toggle',
        topics: ['ui.optimistic', 'projects.board', 'layout.learning'],
    },
    {
        side: 'Inertia',
        category: 'Visits',
        feature: 'Manual visits & partial reloads',
        how: 'Filters with router.get(preserveState, replace, only)',
        topics: ['projects.index', 'tasks.index'],
    },
    {
        side: 'Inertia',
        category: 'Visits',
        feature: 'useHttp & network errors',
        how: 'Assignee picker JSON; one offline message for the app',
        topics: ['ui.http'],
    },
    {
        side: 'Inertia',
        category: 'Visits',
        feature: 'useRemember',
        how: 'Search inputs survive back/forward',
        topics: ['projects.index', 'search.index'],
    },
    {
        side: 'Inertia',
        category: 'Visits',
        feature: 'History encryption & clearing',
        how: 'encrypt_history(true); logout calls clear_history',
        topics: ['layout.shared', 'auth.login'],
    },
    {
        side: 'Inertia',
        category: 'Visits',
        feature: 'External redirects',
        how: '/help uses inertia::location for a full-page visit',
        topics: ['layout.nav'],
    },
    {
        side: 'Inertia',
        category: 'Visits',
        feature: 'Echo integration',
        how: 'Presence avatars, typing whispers and teammate toasts',
        topics: ['projects.presence', 'tasks.comments', 'events.client'],
    },
    {
        side: 'Inertia',
        category: 'Visits',
        feature: 'Client-side visits',
        how: 'router.push gives the status filter its own history entry; appendToProp / replaceProp add broadcast comments',
        topics: ['ui.views', 'tasks.comments'],
    },
    {
        side: 'Inertia',
        category: 'Interface',
        feature: 'shadcn/ui components',
        how: 'Selects, calendar, dialogs, tables, menus, switches and toasts',
        topics: ['ui.design-system'],
    },
    {
        side: 'Inertia',
        category: 'Visits',
        feature: 'View transitions',
        how: 'Page navigations cross-fade the content area; partial reloads and posts skip it',
        topics: ['app.transitions'],
    },
    {
        side: 'Inertia',
        category: 'Navigation',
        feature: 'Layout props, scroll regions & preserveErrors',
        how: 'Project marked in the sidebar, feed scroll restored on Back, reloads that keep form errors',
        topics: ['ui.page-details'],
    },
];
