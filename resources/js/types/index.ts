/** Mirrors `UserSummary` in src/models/user.rs. */
export interface UserSummary {
    id: number;
    name: string;
    email: string;
    avatar_url: string | null;
}

/** Mirrors `Preferences`, the JSON column on users (src/models/user.rs). */
export interface Preferences {
    theme: 'system' | 'light' | 'dark';
    digest: boolean;
    learning_mode: boolean;
}

/** A full `User` row as serialized by `#[model]`; `password` and `api_token` are `#[serde(skip)]`. */
export interface User {
    id: number;
    name: string;
    email: string;
    email_verified_at: string | null;
    avatar_path: string | null;
    is_admin: boolean;
    preferences: Preferences;
    created_at: string;
    updated_at: string;
}

export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';
export type Priority = 'low' | 'medium' | 'high' | 'urgent';
export type MemberRole = 'owner' | 'editor' | 'viewer';
export type ProjectColor = 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky' | 'violet';

export interface Project {
    id: number;
    owner_id: number;
    name: string;
    slug: string;
    description: string | null;
    color: ProjectColor;
    webhook_url: string | null;
    wait_for_checks?: boolean;
    archived_at: string | null;
    created_at: string;
    updated_at: string;
    owner?: User;
    tasks_count?: number;
    open_tasks_count?: number;
    /** Set on an optimistic card until the server’s one replaces it. */
    pending?: boolean;
}

export interface Attachment {
    id: number;
    task_id: number;
    user_id: number;
    name: string;
    size: number;
    created_at: string;
    user?: User;
}

export interface Task {
    id: number;
    project_id: number;
    creator_id: number;
    assignee_id: number | null;
    title: string;
    body: string;
    status: TaskStatus;
    priority: Priority;
    due_on: string | null;
    completed_at: string | null;
    created_at: string;
    updated_at: string;
    project?: Project;
    creator?: User;
    assignee?: UserSummary | User | null;
    /** Set on an optimistic row until the server's one replaces it. */
    pending?: boolean;
    attachments?: Attachment[];
    comments_count?: number;
}

export interface ChecklistItem {
    id: number;
    title: string;
    done: boolean;
}

/** Mirrors `ProjectStats` in src/actions/project_stats.rs. */
export interface ProjectStats {
    total: number;
    done: number;
    overdue: number;
    progress: number;
    computed_at: string;
}

/** The payload of the `TaskChanged` and `ProjectChanged` broadcasts (src/events/mod.rs). */
export interface ChangeEvent {
    project_id: number;
    actor_id: number | null;
    actor: string | null;
    summary: string | null;
}

/** Built by `describe_activity` in src/http/handlers/dashboard.rs. */
export interface ActivityEntry {
    id: number;
    description: string;
    user: UserSummary | null;
    subject: { kind: 'task' | 'project'; title: string; url: string };
    when: string;
}

export interface InboxItem {
    id: number;
    user_id: number;
    title: string;
    body: string;
    url: string | null;
    read_at: string | null;
    created_at: string;
}

export interface PaginatorLink {
    url: string | null;
    label: string;
    page: number | null;
    active: boolean;
}

/** The JSON shape of `laravel::pagination::Paginator<T>`. */
export interface Paginator<T> {
    current_page: number;
    data: T[];
    from: number | null;
    to: number | null;
    last_page: number;
    per_page: number;
    total: number;
    links: PaginatorLink[];
    next_page_url: string | null;
    prev_page_url: string | null;
}

/** The JSON shape of a cursor paginator. */
export interface CursorPaginator<T> {
    data: T[];
    per_page: number;
    next_cursor: string | null;
    prev_cursor: string | null;
    next_page_url: string | null;
    prev_page_url: string | null;
}

export interface RecentProject {
    name: string;
    slug: string;
    color: ProjectColor;
}

/** Props every page receives from `HandleInertiaRequests::share` (src/http/middleware/handle_inertia_requests.rs). */
export interface SharedProps {
    name: string;
    auth: {
        user: UserSummary | null;
        is_admin: boolean;
        verified: boolean;
        preferences: Preferences | null;
    };
    status: string | null;
    features: Record<string, boolean | string>;
    unread?: number;
    recent_projects?: RecentProject[];
    [key: string]: unknown;
}
