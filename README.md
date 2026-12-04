# Shipyard: a guided tour of Laravel for Rust + Inertia

Shipyard is a real-time team task tracker that uses most features of Laravel for Rust and Inertia v3. Turn on **Learning mode** in the sidebar to see which framework features each part of the UI uses, read the real source code, and jump to the file and line. `/learn` lists the features and where they are used. `PLAN.md` lists what was left out.

## Try it with Docker (no Rust or Node needed)

```sh
git clone https://github.com/peter-emad99/shipyard-laravel-rust.git
cd shipyard-laravel-rust
docker compose up --build
```

The first build compiles the Rust binary in release mode, so it takes a few minutes. After that, open http://localhost:8000 and log in as `test@example.com` / `password`.

Compose starts five containers, sharing a SQLite database in a volume:

| Service     | Runs                         | Port |
|-------------|------------------------------|------|
| `app`       | web server (migrates and seeds on first boot) | 8000 |
| `queue`     | `queue:work`                 |      |
| `scheduler` | `schedule:work`              |      |
| `reverb`    | `reverb:start` (WebSockets)  | 8080 |
| `ssr`       | `node bootstrap/ssr/app.js`: renders each page's first HTML on the server (Inertia SSR) |      |

To see real-time updates, open the same project in a normal window and a private window, logged in as different users. Run console commands with `docker compose exec app laravel-rust <command>` (for example `tasks:overdue`). Sent mail is written to the log: `docker compose logs -f queue`. Start over with a fresh database: `docker compose down -v`.

## Installing and running it locally

Use this when you want to change the code and see it reload.

### 1. Prerequisites

- **Rust 1.99 or newer.** Install it with [rustup](https://rustup.rs): `curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh`. If you already have Rust, run `rustup update`.
- **Node.js 22.18+ or 24.11+**, with npm. Get it from [nodejs.org](https://nodejs.org) or a version manager such as `nvm`.
- Nothing else. The database is a SQLite file, and the WebSocket server (Reverb) is built into the app.

### 2. Install

```sh
git clone https://github.com/peter-emad99/shipyard-laravel-rust.git
cd shipyard-laravel-rust

cp .env.example .env                 # local settings
npm install                          # frontend dependencies
cargo run -- key:generate            # first run compiles the app (a few minutes), then writes APP_KEY to .env
cargo run -- migrate:fresh --seed    # create the database and load the demo workspace
```

### 3. Run

```sh
npm run dev
```

That one command starts five processes and restarts the Rust ones when you edit `src/`:

| Process    | What it is                               |
|------------|------------------------------------------|
| `server`   | the app at http://localhost:8000         |
| `queue`    | the queue worker (emails, exports, webhooks) |
| `reverb`   | the WebSocket server on port 8080        |
| `schedule` | the scheduler (runs scheduled tasks every minute) |
| `vite`     | frontend hot reload                      |

Open http://localhost:8000 and log in as `test@example.com` / `password` (admin). `abigail@example.com` and `james@example.com` use the same password.

Pages are server-side rendered (`INERTIA_SSR=true`): while `npm run dev` is running, Vite renders them. To try a production build locally, run `npm run build:ssr` and start `node bootstrap/ssr/app.js` next to the app. If the SSR server isn't running, pages simply render in the browser instead.

### 4. Try it

- **Learning mode:** switch it on at the bottom of the sidebar. Each part of the UI gets a 🎓 badge; click one to see the features it uses and its real source. `/learn` has the full feature table.
- **Real time:** open the same project in a normal window and a private window, logged in as different users, then add or complete tasks.
- **Emails:** they're written to the `queue` output. In debug mode you can also preview them at `/mail-preview/welcome`.

### Useful commands

```sh
cargo test                          # feature tests
cargo run -- list                   # every console command
cargo run -- tasks:overdue          # app commands: also users:promote, api-tokens:issue
cargo run -- schedule:list          # scheduled tasks
cargo run -- migrate:fresh --seed   # reset the demo data
npm run types:check && npm run check
```

### Learn Rust with it

Open `/rust` for fifteen lessons on reading Rust and how it runs and thinks, coming from PHP and JavaScript, with a reference at `/rust/reference`. The exercises are in [`learn-rust/`](learn-rust/README.md), a small separate crate.

After changing any lesson content, or code that a lesson points at, run `npm run check:learning`. It runs every prediction, compiles every broken example, and checks every code reference still matches the source.

### Troubleshooting

- **"Address already in use" on 8000 or 8080:** the Docker setup is still running. Stop it with `docker compose down`.
- **Nothing updates live:** use `localhost` (not `127.0.0.1`) in every window, and check that the `reverb` process is running in the `npm run dev` output.
- **`rustc` too old:** run `rustup update`. The app needs Rust 1.99 or newer.

---

<p align="center"><a href="https://laravel.com" target="_blank"><img src="https://raw.githubusercontent.com/laravel/art/master/logo-lockup/5%20SVG/2%20CMYK/1%20Full%20Color/laravel-logolockup-cmyk-red.svg" width="400" alt="Laravel Logo"></a></p>

## About Laravel

Laravel for Rust is a full-stack web framework built for ambitious applications. We believe building software should be a productive, rewarding experience from day one. Laravel gives you everything you need out of the box by handling the foundational pieces of modern web development, such as:

- [Simple, fast routing engine](https://laravel.com/rust/docs/routing).
- Modern frontends in React or Vue with [Inertia](https://laravel.com/rust/docs/inertia).
- Expressive [request validation](https://laravel.com/rust/docs/validation).
- Multiple back-ends for [session](https://laravel.com/rust/docs/session) and [cache](https://laravel.com/rust/docs/cache) storage.
- Expressive, intuitive [database ORM](https://laravel.com/rust/docs/models).
- Database agnostic [schema migrations](https://laravel.com/rust/docs/migrations).
- [Robust background job processing](https://laravel.com/rust/docs/queues).
- [Concurrent task management](https://laravel.com/rust/docs/tasks).
- [Durable, fault-tolerant workflows](https://laravel.com/rust/docs/workflows).
- [Real-time event broadcasting](https://laravel.com/rust/docs/broadcasting).

Laravel is accessible, powerful, and provides tools required for large, robust applications.

## Learning Laravel

Laravel for Rust has extensive and thorough [documentation](https://laravel.com/rust/docs), making it a breeze to get started with the framework. If you're new to Laravel for Rust, start with the [installation guide](https://laravel.com/rust/docs/installation).

## Code of Conduct

In order to ensure that the Laravel community is welcoming to all, please review and abide by the [Code of Conduct](https://laravel.com/docs/contributions#code-of-conduct).

## Security Vulnerabilities

If you discover a security vulnerability within Laravel, please send an e-mail to Taylor Otwell via [taylor@laravel.com](mailto:taylor@laravel.com). All security vulnerabilities will be promptly addressed.

## License

Laravel for Rust is open-sourced software licensed under the [MIT license](https://opensource.org/licenses/MIT).
