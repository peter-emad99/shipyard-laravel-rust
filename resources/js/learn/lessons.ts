export interface Lesson {
    question: string;
    steps: string[];
    /** What the database received, captured with `db::listen` and shortened. */
    sql: string;
    why: string;
    tryIt: string;
}

const MY_PROJECTS = '(/* your active project IDs */)';

/** Plain-language walkthroughs of the app's queries, keyed by topic ID. */
export const lessons: Record<string, Lesson> = {
    'reports.leaderboard': {
        question: 'Who finished the most tasks in the last 30 days, and how much is still on their plate?',
        steps: [
            '`join` puts each task next to the person it is assigned to. Tasks without an assignee drop out.',
            '`group_by` folds all of one person’s tasks into one row.',
            '`count(case when … then 1 end)` counts only the rows that match, so two different counts come from one pass over the table.',
            '`having` filters after grouping. `where` can’t, because the count doesn’t exist until the rows are grouped.',
            '`rank() over (order by …)` numbers the grouped rows. Equal counts get the same position.',
        ],
        sql: `select users.id, users.name,
       count(case when tasks.completed_at >= ? then 1 end) as completed,
       count(case when tasks.completed_at is null then 1 end) as open,
       rank() over (order by count(case when tasks.completed_at >= ? then 1 end) desc) as position
from tasks
inner join users on users.id = tasks.assignee_id
where tasks.project_id in ${MY_PROJECTS}
group by users.id, users.name
having count(case when tasks.completed_at >= ? then 1 end) > ?
order by position, users.name
limit 5`,
        why: 'One query returns both counts and the ranking. Doing it in Rust would mean loading every task. `db::raw!` is only used where the builder has no method, and `{since}` inside it is still a bound parameter.',
        tryIt: 'Change the 30 days in `leaderboard`, or add a `count(case when tasks.priority = …)` column and show it on the page.',
    },
    'reports.throughput': {
        question: 'How many tasks were finished each day, and what is the running total?',
        steps: [
            'The inner query groups finished tasks by calendar date: one row per day that had any.',
            '`db::sub(daily, "daily")` turns that query into a table the outer query can select from. This is a *derived table*.',
            '`sum(completed) over (order by day)` adds up everything up to and including each row. It does not collapse rows like `group_by`.',
            'Days with nothing finished have no row, so `daily_throughput` walks all 14 days in Rust and fills the gaps.',
        ],
        sql: `select day, completed, sum(completed) over (order by day) as running_total
from (
    select strftime('%Y-%m-%d', completed_at) as day, count(*) as completed
    from tasks
    where project_id in ${MY_PROJECTS}
      and strftime('%Y-%m-%d', completed_at) >= ?
    group by strftime('%Y-%m-%d', completed_at)
) as daily
order by day`,
        why: 'The window function needs the daily counts to exist first. Splitting it into two steps keeps each one readable. Wrapping the column in a date function stops an index on it from helping; on a big table, compare the raw timestamp instead.',
        tryIt: 'Compare with “Workload”, which generates the missing days inside SQL instead of in Rust.',
    },
    'reports.cte': {
        question: 'How many open tasks are due on each of the next 14 days, including days with none?',
        steps: [
            'A CTE (`WITH name AS (…)`) gives a query a name, so later parts read like steps.',
            '`days` is recursive: it starts with today, then keeps adding one day to its own last row until it reaches the end.',
            '`my_projects` and `due_tasks` are ordinary CTEs that name the scope and the grouped counts.',
            'The `LEFT JOIN` starts from `days`, so a day with no tasks still gets a row, and `coalesce` turns its missing count into 0.',
        ],
        sql: `WITH RECURSIVE days (day) AS (
    SELECT date(?)
    UNION ALL
    SELECT date(day, '+1 day') FROM days WHERE day < date(?)
),
my_projects AS (…),
due_tasks AS (SELECT due_on, count(*) AS due FROM tasks WHERE … GROUP BY due_on)
SELECT days.day, coalesce(due_tasks.due, 0) AS due
FROM days LEFT JOIN due_tasks ON due_tasks.due_on = days.day
ORDER BY days.day`,
        why: 'The query builder has no CTE methods, so this is `db::query!`. Variables in `{braces}` are bound, never pasted into the SQL. The cost: date arithmetic differs per database, and this one is written for SQLite.',
        tryIt: 'Remove the `LEFT JOIN`’s `LEFT` and watch the empty days disappear from the chart.',
    },
    'reports.activity': {
        question: 'What was the last thing that happened in each project?',
        steps: [
            'An activity belongs to a project directly, or to a task inside it. Two queries find the two kinds, each returning `project_id` and `activity_id`.',
            '`union_all` stacks the two results into one list.',
            'Grouping that list by project and taking `max(activity_id)` keeps the newest activity per project.',
            'Two left joins bring back the activity’s text and its author. `left_join` keeps projects that have no activity.',
        ],
        sql: `select projects.name, projects.slug, projects.color,
       activities.description, users.name as user_name, activities.created_at as happened_at
from projects
left join (
    select project_id, max(activity_id) as activity_id
    from (
        select subject_id as project_id, id as activity_id from activities where subject_type = ? …
        union all
        select tasks.project_id, activities.id from activities inner join tasks on … 
    ) as entries
    group by project_id
) as latest on latest.project_id = projects.id
left join activities on activities.id = latest.activity_id
left join users on users.id = activities.user_id
where projects.id in ${MY_PROJECTS}
order by latest.activity_id desc
limit 8`,
        why: 'This is the “newest row per group” problem. Asking for the latest activity once per project would run a query for each one (an N+1). Using `max(id)` works because newer activities always have higher IDs.',
        tryIt: 'Swap the first `left_join` for `join` and see which projects vanish.',
    },
    'reports.attention': {
        question: 'Which tasks are overdue, and which have been in progress for a week without a change?',
        steps: [
            'A builder is a value. `open_tasks` holds the part both lists share and is cloned.',
            'Each clone adds its own filter, plus a fixed `reason` column that says which list a row came from.',
            '`!is_overdue` in the second branch stops a task from appearing twice.',
            'The order and the limit are added after the union, so they apply to the combined list.',
        ],
        sql: `select * from (
    select tasks.id, tasks.title, …, 'overdue' as reason from tasks inner join projects on …
    where … and tasks.due_on is not null and tasks.due_on < ?
)
union all
select * from (
    select tasks.id, tasks.title, …, 'stale' as reason from tasks inner join projects on …
    where … and tasks.status = ? and tasks.updated_at < ?
      and not (tasks.due_on is not null and tasks.due_on < ?)
)
order by reason, due_on, id
limit 8`,
        why: '`due_on.is_not_null()` matters: `not (null < date)` is *unknown* in SQL, not true, so without it every stale task with no due date would be left out.',
        tryIt: 'Add a third branch for unassigned urgent tasks with `reason` set to `unassigned`.',
    },
    'reports.trend': {
        question: 'How did the number of open and finished tasks change over the last 30 days?',
        steps: [
            'Yesterday’s open count can’t be recomputed today, because tasks change. So a nightly job stores it.',
            'The job counts every project with a grouped left join, so projects without tasks get zeros.',
            '`upsert` inserts a row per project and day, or updates it when the pair already exists.',
            'The chart then only sums stored rows per day, which stays fast however many tasks there are.',
        ],
        sql: `select day, sum(open_tasks) as open, sum(done_tasks) as done
from project_snapshots
where project_id in ${MY_PROJECTS} and day >= ?
group by day
order by day`,
        why: 'The unique index on `(project_id, day)` is what makes the upsert safe to run twice. Without it, a rerun would add duplicates.',
        tryIt: 'Run the scheduled job twice and check that the row count stays the same.',
    },
    'reports.subqueries': {
        question: 'How do I limit a query to “my projects” without loading them first?',
        steps: [
            '`user.projects().query()` already knows how to join through the members table.',
            '`.select_column(Project::id)` narrows it to one column, which makes it usable as a list of values.',
            '`project_id.is_in(that)` places it inside the other query. Nothing runs until the outer query does.',
        ],
        sql: `select status, count(*)
from tasks
where project_id in (
    select projects.id from projects
    inner join project_user on project_user.project_id = projects.id
    where project_user.user_id = ? and projects.archived_at is null
)
group by status`,
        why: 'One round trip instead of two, no long list of IDs sent back to the database, and the access rule lives in one place.',
        tryIt: 'Find the same `project_ids` value passed into every query in `handlers/reports.rs`.',
    },
    'dashboard.stats': {
        question: 'How many projects, open tasks and overdue tasks do I have, and what got done this week?',
        steps: [
            'Each number is its own small `count()`, so each can use its own index and is easy to read.',
            '`task::try_join!` runs all four at the same time and stops at the first error.',
            '`Task::open()` and `Task::overdue()` are conditions written once on the model and combined with `&`.',
            '`cache::flexible` keeps the answer under a key for this user: fresh for a minute, then shown at once while a new one is counted.',
        ],
        sql: `select count(*) from projects inner join project_user on … where project_user.user_id = ? and archived_at is null
select count(*) from tasks where assignee_id = ? and completed_at is null
select count(*) from tasks where assignee_id = ? and completed_at is null and due_on < ?
select count(*) from tasks where project_id in ${MY_PROJECTS} and completed_at > ?`,
        why: 'The four counts have different filters and scopes, so one query wouldn’t be simpler. Compare project stats, where the filter is the same and one row is enough. Creating a project forgets the key, so the number is right straight away.',
        tryIt: 'Add an “unassigned” count and watch it run alongside the others.',
    },
    'dashboard.activity': {
        question: 'What happened lately in my projects, or in the tasks inside them?',
        steps: [
            'An activity’s `subject` can be a task or a project. The pair `subject_type` and `subject_id` says which.',
            '`.of::<Task>().exists_where(…)` means “the subject is a task, and that task matches”.',
            '`|` joins the two possibilities, and `.with(…)` loads users and subjects in separate queries.',
        ],
        sql: `select activities.* from activities
where (subject_type = ? and exists (
        select * from tasks where tasks.project_id in ${MY_PROJECTS} and tasks.id = activities.subject_id))
   or (subject_type = ? and exists (
        select * from projects where projects.id in ${MY_PROJECTS} and projects.id = activities.subject_id))
order by created_at desc
limit 15`,
        why: '`exists` asks yes or no and never multiplies rows the way a join can. Loading subjects with `.with` takes one query per type, not one per activity.',
        tryIt: 'Compare it with “Latest activity” on Reports, which keeps only the newest one per project.',
    },
    'dashboard.insights': {
        question: 'How are my tasks spread over the statuses, and which projects are busiest?',
        steps: [
            '`group_by(["status"])` with `count(*)` returns one row per status in a single query.',
            'Rows arrive as `(TaskStatus, i64)` tuples, so no struct is needed.',
            'Statuses with no tasks have no row, so the code goes through all four and uses 0 when one is missing.',
            '`with_count` and `order_by(Project::open_tasks.count().desc())` sort projects by a related count.',
        ],
        sql: `select status, count(*) from tasks where project_id in ${MY_PROJECTS} group by status

select projects.* from projects
where projects.id in ${MY_PROJECTS}
order by (select count(*) from tasks
          where tasks.completed_at is null and tasks.project_id = projects.id) desc
limit 3`,
        why: 'Counting each status separately would be four queries. Sorting by the relation in SQL means only three projects are loaded, instead of all of them.',
        tryIt: 'Change the limit, or sort by `Project::tasks.count()` and see the order change.',
    },
    'projects.stats': {
        question: 'For one project: how many tasks in total, done, and overdue?',
        steps: [
            '`count(*)` counts every row.',
            '`count(completed_at)` skips rows where it is null, so it counts finished tasks.',
            '`count(case when … then 1 end)` counts only overdue ones.',
            '`.sole()` expects exactly one row and reads it into a tuple.',
        ],
        sql: `select count(*), count(completed_at),
       count(case when completed_at is null and due_on < ? then 1 end)
from tasks
where project_id = ?
limit 2`,
        why: 'All three numbers share one filter, so one pass over the rows answers them. `limit 2` is how `.sole()` notices when there is more than one row.',
        tryIt: 'Add an “unassigned” count as a fourth tuple value.',
    },
    'projects.index': {
        question: 'Which projects am I in, and how far along is each?',
        steps: [
            '`user.projects()` joins through `project_user`.',
            'Filters are optional values: `filter(None)` changes nothing, so the search only applies when there is text.',
            '`.with(Project::owner)` loads all the owners in one extra query.',
            '`.with_count((tasks, open_tasks))` adds two counts with one grouped query each.',
        ],
        sql: `select projects.* from projects
inner join project_user on project_user.project_id = projects.id
where project_user.user_id = ? and projects.archived_at is null
order by projects.name

select users.* from users where users.id in (?)
select project_id, count(*) from tasks where project_id in (?) group by project_id
select project_id, count(*) from tasks where completed_at is null and project_id in (?) group by project_id`,
        why: 'Four queries whether you have 3 projects or 300. Reading `project.owner` without `.with` would panic and tell you what to add, so an N+1 can’t slip in.',
        tryIt: 'Remove `.with(Project::owner)` and read the error.',
    },
    'tasks.index': {
        question: 'Which tasks match these filters, across all my projects?',
        steps: [
            'A subquery limits tasks to your projects.',
            'Every filter is an `Option`, so unset ones disappear from the SQL.',
            '`paginate` runs a `count(*)` first to know how many pages there are.',
            'With a search term, the matching IDs go to `Task::search`, because the search engine can’t run the subquery itself.',
        ],
        sql: `select count(*) from tasks
where project_id in (select projects.id from projects inner join project_user on … where user_id = ?)
  and assignee_id = ?

select tasks.* from tasks where … order by completed_at, due_on, id desc limit 12 offset 0`,
        why: 'Ending the order with `id` makes it stable: rows with equal dates keep their place, so none is skipped or repeated between pages.',
        tryIt: 'Add a “due this week” filter to `TaskFilters` and one more `.filter(…)`.',
    },
    'tasks.create': {
        question: 'Which projects am I allowed to add tasks to?',
        steps: [
            '`.joined()` returns each project together with its row in the members table.',
            '`Membership::role.ne(Viewer)` filters on a column of that join table.',
            'Active projects and the role are combined with `&`.',
        ],
        sql: `select projects.*, project_user.role as laravel_join_role, …
from projects
inner join project_user on project_user.project_id = projects.id
where project_user.user_id = ? and projects.archived_at is null and project_user.role <> ?
order by projects.name`,
        why: 'The list is only a convenience. `ProjectPolicy::update` still checks every request, because a browser can send any slug.',
        tryIt: 'Log in as a viewer and check that the project isn’t offered.',
    },
};
