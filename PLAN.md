# Plan

Goal: finish Shipyard as a demo of Laravel for Rust and Inertia, then port it to Laravel for Go once.

## Done (commit 1, branch `shipyard-learning`)

- [x] Learning hub scopes, query lessons, and the PHP comparison
- [x] Reports with CTEs, window functions, and daily snapshots
- [x] Project table and board, inline add, New project dialog, shadcn components
- [x] Optimistic updates, async visits, and a steady project page
- [x] Rust basics page (now `/rust/reference`)

## Next: features not used yet

Each step is built, tested, added to the Learning hub, then committed and pushed.

1. [x] **Comments**: merge props with `match_on` and "Load more" (`reset`), and live comments with `appendToProp`
2. [x] **Prefetching**: `cacheTags` / `invalidateCacheTags` instead of clearing everything, `usePrefetch`, instant visits from task rows
3. [x] **Forms**: `useFormContext`, `disableWhileProcessing`, `cancelOnUnmount`, cancelling an upload
4. [x] **Requests**: `useHttp` assignee picker, `router.flash`, `router.push`, `onNetworkError` offline message
5. [x] **Live values**: `broadcast_props`, with `useProp` / `replaceProp` on the client
6. [x] **Page details**: layout props, scroll regions, `preserveErrors`, `head-key`
7. [x] **Validation**: a custom rule; nested objects and lists (task checklist)
8. [x] **Queues**: a job chain and job middleware
9. [x] **Workflows**: parallel steps, an inbox for several reviewers, resume and webhook URLs
10. [x] **Responses**: export progress as an event stream, streamed JSON export
11. [x] **Models**: `first_or_create`, `+=` counters, `replicate` (duplicate a task), row locks
12. [x] **Cache, services, tracing**: `cache::flexible`, background tasks, a swappable service, custom spans
13. [x] **Final check**: compare every docs heading with the code, update the feature matrix, remove false claims

14. [x] **Learn Rust**: lessons (`/rust`) and exercises (`learn-rust/`)

## Left out

- Precognition: laravel-rust 0.1.4 has no server support
- Social login, SMS, Slack, Redis, S3, semantic search: need outside accounts or servers
- Domain routes and processes: no natural use here
- From the final comparison of every docs heading with the code, also unused because nothing here needs them: `context::once`, read/write connections, has-one-through and many-to-many polymorphic relationships, `update_or_create`, optional route parameters, encrypted-key rotation, inline mail images, HTTP client pools and streaming, custom drivers and transports, packages, and OpenTelemetry export

## Then: the Go port

1. [ ] Install Go 1.27 (1.26.5 is installed). Laravel for Go is in beta.
2. [ ] Reuse the React pages; port the backend one area at a time with its tests
3. [ ] Replace `resources/js/learn/language.ts`, `course.ts` and `learn-rust/`, lessons, and code references with Go ones
