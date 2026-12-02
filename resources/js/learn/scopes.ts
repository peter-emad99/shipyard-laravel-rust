import {
    Bell,
    Boxes,
    Database,
    FormInput,
    Gauge,
    KeyRound,
    LayoutTemplate,
    type LucideIcon,
    Network,
    Radio,
    Rocket,
    Route,
    ServerCog,
    ShieldCheck,
    TableProperties,
    Workflow,
} from 'lucide-react';

import { type FeatureRow, featureMatrix, topicById } from './registry';

export interface Scope {
    id: string;
    title: string;
    icon: LucideIcon;
    /** What this part of the architecture is for. */
    summary: string;
    /** How a request or a change moves through it in this app. */
    flow: string[];
    /** Where to look first. */
    files: string[];
    topics: string[];
    features: string[];
}

export const scopes: Scope[] = [
    {
        id: 'routing',
        title: 'Routing & middleware',
        icon: Route,
        summary:
            'Routes map a URL and method to a handler. Middleware wraps groups of routes to check or change every request before and after it.',
        flow: [
            'Browser asks for a URL',
            'Router finds the route',
            'Middleware runs from the outside in',
            'Handler answers',
        ],
        files: ['src/routes/web.rs', 'src/routes/api.rs', 'src/http/middleware/mod.rs'],
        topics: [
            'app.bootstrap',
            'public.about',
            'public.head',
            'projects.archive',
            'auth.verify',
            'admin.features',
            'projects.board',
        ],
        features: [
            'Routing, groups & prefixes',
            'route.inertia & redirects',
            'Middleware (built-in & custom)',
            'Rate limiting',
            'Head metadata',
        ],
    },
    {
        id: 'controllers',
        title: 'Controllers (handlers)',
        icon: ServerCog,
        summary:
            'What PHP calls a controller is a module of async functions here. Arguments are extracted from the request: the user, the model in the URL, the validated body.',
        flow: [
            'Extractors read the request',
            'Policy checks access',
            'Action or query does the work',
            'Page or redirect goes back',
        ],
        files: ['src/http/handlers/projects.rs', 'src/http/handlers/tasks.rs', 'src/actions/tasks.rs'],
        topics: [
            'projects.index',
            'projects.create',
            'projects.archive',
            'admin.users',
            'tasks.index',
            'tasks.edit',
            'projects.edit',
            'profile.api',
        ],
        features: ['Resource handlers & sub-resources', 'Error handling', 'JSON API'],
    },
    {
        id: 'validation',
        title: 'Validation & input',
        icon: FormInput,
        summary:
            'A struct describes the body. The handler only runs once it is valid, so inside it every field already has its real type.',
        flow: [
            'Form posts JSON',
            '`Valid<Input>` checks each rule',
            'Errors go back to the form',
            'Or the struct fills the model',
        ],
        files: ['src/http/handlers/project_tasks.rs', 'src/http/handlers/tasks.rs'],
        topics: [
            'projects.create',
            'projects.edit',
            'projects.new-task',
            'projects.members',
            'tasks.edit',
            'profile.update',
            'auth.register',
        ],
        features: [
            '#[laravel::input] & fills',
            '#[laravel::query]',
            'Sometimes<T>',
            'Authorization in inputs',
            'Error bags',
            'invalid! & custom messages',
        ],
    },
    {
        id: 'auth',
        title: 'Auth & permissions',
        icon: KeyRound,
        summary:
            'Authentication answers who you are: a session or an API token. Policies answer what you may do with one project or task.',
        flow: [
            'Guard finds the user',
            'Verified email is required',
            'Policy allows or denies',
            'Page gets `can` flags',
        ],
        files: ['src/models/project.rs', 'src/models/task.rs', 'src/services', 'src/http/handlers/auth'],
        topics: [
            'auth.login',
            'auth.register',
            'auth.passwords',
            'auth.verify',
            'projects.policy',
            'profile.security',
            'profile.api',
        ],
        features: [
            'Session guard & auth pages',
            'Password reset & verification',
            'Policies',
            'Custom request guard',
            'Authorization in inputs',
        ],
    },
    {
        id: 'queries',
        title: 'Database queries',
        icon: Database,
        summary:
            'From a simple filter to joins, grouping, window functions, unions, subqueries and CTEs. Every topic here has a step-by-step lesson with the SQL it runs.',
        flow: [
            'Start from a model or `db::table`',
            'Filter and join',
            'Group, rank or combine',
            'Read rows into structs or tuples',
        ],
        files: ['src/reports.rs', 'src/http/handlers/dashboard.rs', 'src/jobs/snapshot_projects.rs'],
        topics: [
            'dashboard.stats',
            'dashboard.insights',
            'dashboard.activity',
            'projects.index',
            'projects.stats',
            'tasks.index',
            'tasks.create',
            'reports.subqueries',
            'reports.leaderboard',
            'reports.throughput',
            'reports.activity',
            'reports.attention',
            'reports.trend',
            'reports.cte',
            'reports.transactions',
        ],
        features: [
            'Typed queries & conditions',
            'Joins, grouping & window functions',
            'Subqueries, derived tables & unions',
            'Raw SQL & CTEs',
            'Upserts',
            'Transactions & streaming',
            'Pagination',
        ],
    },
    {
        id: 'models',
        title: 'Models & migrations',
        icon: TableProperties,
        summary:
            'A model is a struct for a table, with its relationships, hooks and policy in the same file. Migrations create the tables, and factories and seeders fill them.',
        flow: [
            'Migration creates the table',
            'Model describes the row',
            'Relationships connect models',
            'Factories make test data',
        ],
        files: ['src/models', 'database/migrations', 'database/seeders/mod.rs'],
        topics: [
            'data.schema',
            'projects.create',
            'projects.members',
            'dashboard.activity',
            'layout.learning',
            'projects.edit',
            'projects.policy',
        ],
        features: [
            'Models, hooks & route keys',
            'Relationships',
            'JSON & encrypted columns, enums',
            'Migrations, factories, seeders',
        ],
    },
    {
        id: 'events',
        title: 'Events & real time',
        icon: Radio,
        summary:
            'Saving a model fires an event. Listeners record the activity and broadcast the change, so every open browser updates and says who did it.',
        flow: [
            'Task is saved',
            '`Updated<Task>` fires',
            'Listener records and broadcasts',
            'Live props refresh everyone',
        ],
        files: [
            'src/events/mod.rs',
            'src/listeners/mod.rs',
            'src/routes/channels.rs',
            'resources/js/hooks/useLiveEvent.ts',
        ],
        topics: [
            'events.flow',
            'events.actor',
            'events.client',
            'projects.tasks',
            'projects.stats',
            'projects.presence',
            'tasks.comments',
            'layout.unread',
        ],
        features: [
            'Events & model events',
            'Listeners (sync & queued)',
            'Broadcasting & Reverb',
            'Live props (real-time)',
            'Echo integration',
        ],
    },
    {
        id: 'queues',
        title: 'Queues & workflows',
        icon: Workflow,
        summary:
            'Slow work leaves the request and runs on a worker. Durable workflows go further: they can wait days for a person and survive a restart.',
        flow: ['Request dispatches a job', 'Worker picks it up', 'Retries or fails', 'Workflow steps run once each'],
        files: ['src/jobs', 'src/workflows', 'src/console/mod.rs'],
        topics: [
            'projects.export',
            'projects.stats',
            'bg.batch',
            'bg.schedule',
            'bg.commands',
            'tasks.review',
            'auth.register',
            'reports.trend',
        ],
        features: [
            'Queued jobs',
            'Debounced jobs & batches',
            'Durable workflows',
            'Scheduling',
            'Concurrency helpers',
            'Console commands',
        ],
    },
    {
        id: 'messaging',
        title: 'Mail & notifications',
        icon: Bell,
        summary:
            'A notification chooses its channels for each user: email, the Inbox, or both. Webhooks tell other systems.',
        flow: [
            'Event happens',
            'Queued listener runs',
            'Notification picks channels',
            'Mail, Inbox or webhook goes out',
        ],
        files: ['src/notifications.rs', 'src/mail.rs'],
        topics: ['bg.mail', 'inbox.channel', 'inbox.scroll', 'inbox.read', 'projects.new-task', 'tasks.complete'],
        features: ['Mail', 'Notifications', 'HTTP client'],
    },
    {
        id: 'storage',
        title: 'Cache, files & search',
        icon: Boxes,
        summary: 'Keep expensive answers for a while, store files on a disk, and find text with the search engine.',
        flow: ['Ask the cache first', 'Compute on a miss', 'Clear it when data changes'],
        files: [
            'src/jobs/forget_project_stats.rs',
            'src/http/handlers/task_attachments.rs',
            'src/http/handlers/search.rs',
        ],
        topics: [
            'dashboard.stats',
            'projects.stats',
            'tasks.attachments',
            'profile.update',
            'projects.export',
            'tasks.index',
            'search.index',
        ],
        features: ['Cache & locks', 'Storage', 'Search'],
    },
    {
        id: 'pages',
        title: 'Inertia pages & props',
        icon: LayoutTemplate,
        summary:
            'Handlers return props, React renders them. Each prop can load now, later, on demand, once, or live, which is how pages stay fast.',
        flow: [
            'First paint with the essentials',
            'Deferred props fill in',
            'Optional ones wait for scroll',
            'Partial reloads fetch one prop',
        ],
        files: ['src/http/middleware/handle_inertia_requests.rs', 'resources/js/app.tsx', 'resources/js/pages'],
        topics: [
            'app.bootstrap',
            'layout.shared',
            'dashboard.activity',
            'dashboard.insights',
            'dashboard.pulse',
            'dashboard.tips',
            'projects.activity',
            'inbox.scroll',
        ],
        features: [
            'Default & persistent layouts',
            'Shared data',
            'Lazy & optional props',
            'Deferred props & groups',
            'Once props',
            '<WhenVisible>',
            '<InfiniteScroll> & merge',
            'Polling',
            'Error pages',
            'Server-driven <head>',
        ],
    },
    {
        id: 'forms',
        title: 'Forms & optimistic UI',
        icon: Rocket,
        summary:
            'The page shows the result before the server answers, and puts the old data back if the request fails.',
        flow: [
            'You act',
            '`optimistic` changes the props',
            'Request runs in the background',
            'Server’s data replaces it, or it rolls back',
        ],
        files: [
            'resources/js/hooks/useTaskActions.ts',
            'resources/js/components/tasks',
            'resources/js/components/NewProjectDialog.tsx',
        ],
        topics: [
            'ui.optimistic',
            'ui.async',
            'ui.inline-add',
            'ui.form-parts',
            'ui.views',
            'projects.create',
            'projects.new-task',
            'tasks.create',
            'tasks.edit',
            'projects.board',
            'tasks.comments',
            'layout.flash',
            'ui.design-system',
        ],
        features: [
            '<Form> component',
            'useForm',
            'Error bags',
            'File uploads & progress',
            'Optimistic updates',
            'Flash data',
            'Client-side visits',
            'shadcn/ui components',
        ],
    },
    {
        id: 'navigation',
        title: 'Navigation & speed',
        icon: Gauge,
        summary:
            'Server rendering for the first load, prefetching for the next one, and layouts that don’t shift while data arrives.',
        flow: [
            'Server sends finished HTML',
            'React hydrates it',
            'Hover prefetches the next page',
            'Transition swaps the content',
        ],
        files: ['resources/js/layouts/AppLayout.tsx', 'resources/css/app.css'],
        topics: [
            'app.ssr',
            'app.stability',
            'app.transitions',
            'ui.async',
            'ui.instant',
            'layout.nav',
            'ui.views',
            'projects.index',
        ],
        features: [
            '<Link> & prefetch',
            'Instant visits',
            'Server-side rendering & <WhenMounted>',
            'Manual visits & partial reloads',
            'useRemember',
            'History encryption & clearing',
            'External redirects',
            'View transitions',
        ],
    },
    {
        id: 'platform',
        title: 'App structure & config',
        icon: Network,
        summary:
            'How the application starts, where services and settings come from, and how features are switched on and off.',
        flow: [
            '`configure()` builds the app',
            'Config comes from the environment',
            'Container provides services',
            'Flags decide what is on',
        ],
        files: ['src/app.rs', 'src/config', 'src/features.rs'],
        topics: [
            'app.bootstrap',
            'admin.features',
            'layout.banner',
            'projects.board',
            'dashboard.insights',
            'bg.commands',
            'profile.api',
        ],
        features: ['Feature flags & lottery', 'Configuration sections', 'Service container', 'Console commands'],
    },
    {
        id: 'testing',
        title: 'Testing',
        icon: ShieldCheck,
        summary: 'Tests send real requests to the app and fake the outside world: mail, queues, events and broadcasts.',
        flow: ['Factory makes data', 'Request as a user', 'Assert the page or redirect', 'Assert what was faked'],
        files: ['tests/projects.rs', 'tests/tasks.rs', 'tests/reports.rs'],
        topics: ['data.tests', 'data.schema', 'events.actor', 'reports.leaderboard'],
        features: ['Testing', 'Migrations, factories, seeders'],
    },
];

export const scopeById = new Map(scopes.map((scope) => [scope.id, scope]));

export const topicsIn = (scope: Scope) => scope.topics.flatMap((id) => topicById.get(id) ?? []);

/** Feature names such as “Error bags” exist for both sides, and both belong. */
export const featuresIn = (scope: Scope): FeatureRow[] =>
    featureMatrix.filter((row) => scope.features.includes(row.feature));
