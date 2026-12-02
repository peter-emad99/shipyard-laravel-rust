# Shipyard: a guided tour of Laravel for Rust + Inertia

Shipyard is a real-time team task tracker that uses nearly every feature of Laravel for Rust and Inertia v3. Turn on **Learning mode** in the sidebar to see which framework features each part of the UI uses, read the real source code, and jump to the file and line. `/learn` has the full feature matrix.

## Try it with Docker (no Rust or Node needed)

```sh
git clone https://github.com/peter-emad99/shipyard-laravel-rust.git
cd shipyard-laravel-rust
docker compose up --build
```

The first build compiles the Rust binary in release mode, so it takes a few minutes. After that, open http://localhost:8000 and log in as `test@example.com` / `password`.

Compose starts four containers from one image, sharing a SQLite database in a volume:

| Service     | Runs                         | Port |
|-------------|------------------------------|------|
| `app`       | web server (migrates and seeds on first boot) | 8000 |
| `queue`     | `queue:work`                 |      |
| `scheduler` | `schedule:work`              |      |
| `reverb`    | `reverb:start` (WebSockets)  | 8080 |

To see real-time updates, open the same project in a normal window and a private window, logged in as different users. Run console commands with `docker compose exec app laravel-rust <command>` (for example `tasks:overdue`). Sent mail is written to the log: `docker compose logs -f queue`. Start over with a fresh database: `docker compose down -v`.

## Running it locally

```sh
cargo run -- migrate:fresh --seed   # schema + demo workspace
npm install && npm run build        # or let `npm run dev` serve assets with Vite
npm run dev                         # server, queue worker, Reverb, scheduler, Vite
```

Open http://localhost:8000 and log in as `test@example.com` / `password` (admin). `abigail@example.com` and `james@example.com` use the same password, so you can open a project in two browsers and watch changes arrive live.

Other useful commands: `cargo test`, `cargo run -- tasks:overdue`, `cargo run -- users:promote`, `cargo run -- api-tokens:issue`, `cargo run -- schedule:list`. In debug mode, mail previews are at `/mail-preview/welcome`.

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
