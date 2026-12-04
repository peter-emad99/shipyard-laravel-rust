# Learning plan: next round of improvements

The plan for `/rust` (Learn Rust), `/rust/reference`, `/learn` (the Learning hub) and `/compare`. It combines the
handoff from the laravel-go agent with what this app still needs. Work top to bottom: each phase can ship on its own.

**Goal:** you can open any file in `src/` and read every line, knowing what the Rust-only parts mean and why they're
there. Exercises stay optional.

## Where we are now

| Handoff item | State in this app |
|---|---|
| Lesson opens with a question, PHP side by side, PHP / JS / Rust table | Done (all 9 lessons) |
| Predictions | 26 written and checked by hand once. **Nothing enforces them** |
| Broken code with error codes | 9 snippets (E0004, E0106, E0277, E0308, E0373, E0382, E0594, E0599). **Not compiled in CI** |
| Decoder (“read any line”) | 3 snippets, 22 symbols. **Not checked against the source** |
| Progress | Only “finished” per lesson in localStorage |
| Review practice, compiler messages | On `/rust/reference`, not searchable, not fed by lesson recall |
| Copy button on code, tabs in URL, search, keyboard nav | Missing |
| Short on time / reader track | A sentence, not a filter |
| Code drawer symbol chips, hub ↔ lesson links, code tours | Missing (`CodeDrawer.tsx` exists, no chips) |
| Modules and Cargo, iterators/closures, macros, idioms, reading a codebase, testing | Only touched inside other lessons |

## Phase 1. Correctness ✅ Done

> Done on 2026-12-04. Every module path, method and identifier in the learning files exists in `laravel-rust` 0.1.4 or
> in `src/`. Every “missing in Rust” verdict on `/compare` was checked against the crate and the `laravel list` commands.
> Fixed: one dead shadcn/ui link and two imprecise notes (why `stats_for` clones the builder; what `try_join!` does).
> Unlike Laravel Go, no invented framework names were found.

Everything else builds on the content being right.

1. **Audit framework names.** Pull every `path::Name`, `Type::method` and `fn_name(` from `registry.ts`, `scopes.ts`,
   `comparison.ts`, `lessons.ts`, `language.ts` and `course.ts`. Grep each one in the installed `laravel-rust` crate
   source (`~/.cargo/registry/src/*/laravel-rust*-0.1.4`) and in `src/`. Read every miss by hand and fix it. Laravel Go
   found ~15 invented or wrong names; expect some here too.
2. **Audit `CodeRef` notes.** Open each `path` + `anchor` and check the note describes what the code really does.
3. Write down what was wrong in the commit message, so the same mistakes aren't repeated.

## Phase 2. Answers checked by tests ✅ Done

> `npm run check:learning` (`scripts/check-learning.mjs`) runs in CI. It compiles and runs every prediction straight
> from `behaviour.ts` and `rustOnly.ts`, so the page and the test can’t drift apart (no copied `predict_*.rs` files).
> It compiles every broken snippet and checks its error code, matches every decoded snippet against its source file,
> resolves every `path` + `anchor`, and checks the lesson lists in `outline.ts`, `course.ts`, `behaviour.ts` and
> `web.rs` agree. `--fast` skips Rust, `--links` also fetches documentation links.

One command, `npm run check:learning`, runs all of these. Add it to CI next to the `solution_*` tests.

1. **Predictions as tests.** Move each prediction's code to `learn-rust/tests/predict_<lesson>.rs`, one `#[test]` per
   prediction, asserting the printed output (capture with a `Vec<String>` log instead of `println!`). Give each
   prediction an `id` in `behaviour.ts`. A script (`scripts/check-learning.mjs`) checks the option marked correct
   matches the test's expected value, and that the snippet shown on the page is the same code as the test.
2. **Broken code must still break.** Each `broken` snippet becomes `learn-rust/broken/<lesson>.rs`. The script runs
   `rustc --edition 2024 --error-format=json` on it and checks the documented code (for example `E0382`) appears.
   Add the error code as a field on `broken` instead of only inside the error text.
3. **Decoder snippets match the source.** Strip the `[[code‖note]]` marks, normalise whitespace, and check the text is
   in the file at `path`. Fails when someone edits `src/` and the lesson goes stale.
4. **Refs resolve.** Every `path` exists and every `anchor` is found in it (all learning files, not just `course.ts`).
5. **Book links** stay a manual check (network), run with `npm run check:learning -- --links`.

## Phase 3. “Read any line”: the Rust-only syntax ✅ Done

> `resources/js/learn/rustOnly.ts` has 33 entries (26 with a real Shipyard line, 7 marked “common elsewhere”), each with
> a checked question. They’re shown on the syntax lesson and on `/rust/reference#rust-only`, searchable and filterable.
> The decoder has 10 real snippets (picker, “Test yourself” mode, “Show it in PHP” on 5). The symbols table is split.
> Every Rust code block shows chips for its Rust-only marks, and every code block has a copy button (part of phase 5).
> Found on the way: the app uses let chains (`if let … && …`, Rust 2024), now explained in the handler snippet.

You asked for this to grow and to explain the Rust way especially. Today it's 3 snippets and a symbols table that
mixes things PHP/JS also have (`.`, `->`, `;`) with things only Rust has.

### 3.1 A “Only in Rust” section

A new part of the syntax lesson, and its own tab on `/rust/reference`. Each entry has:

- **What it looks like** and **how to say it aloud** (“`let Some(user) = auth else { … }`: take the user out, or
  leave”).
- **The nearest PHP / JS** and **why it's different** (what Rust gets from it).
- **A real line from Shipyard**, clickable, opening the file in the code drawer.
- **Decoded:** every part of that line clickable.
- **A one-question check** (what happens if…).

Entries, ordered by how often they appear in `src/` (counted with grep):

| Group | Syntax | Uses in `src/` |
|---|---|---|
| Errors | `?` after a call (and why the function must return `Result`) | 251 |
| Errors | `.unwrap_or(…)`, `.unwrap_or_default()`, `.ok()`, `.expect("…")` | 16+ |
| Types | `::<T>` turbofish: choosing the type by hand | 38 |
| Async | `async move { … }` and `move \|x\| …`: the block takes what it uses | 29 + 29 |
| Patterns | `match` with enums, `\|` alternatives, guards (`x if x > 0 =>`), `_` | 28 |
| Patterns | `if let Some(x) = …` | 17 |
| Patterns | `let Some(x) = … else { return … };` (let-else) | 10 |
| Patterns | `while let`, `matches!(…)`, destructuring `let Task { id, .. } = task` | 2 + 1 |
| Ownership | `&`, `&mut`, `*`, `.clone()`, `mut` on the binding vs `&mut` on the type | many |
| Ownership | `'static` and `'a`: lifetimes in signatures | 3 |
| Items | `#[derive(…)]`, `#[model]`, `#[laravel::test]`: attributes and derive macros | 56 |
| Items | `impl Type { … }` vs `impl Trait for Type`, `Self` vs `self`, `Self::` | 10+ |
| Items | `impl Trait` in arguments and returns (`impl Into<String>`, `-> impl Responder`) | 9 + 8 |
| Items | `const`, `static`, `pub`, `pub(crate)`, `mod`, `use … as …` | 8+ |
| Expressions | Blocks return their last line (no `return`, no `;`) | everywhere |
| Expressions | `let x = if … { a } else { b };`, `let x = match …` | many |
| Expressions | Shadowing: `let id = id.trim();` re-uses a name with a new value | some |
| Expressions | `as` casts, `.0` on tuple structs, `()` the unit value, `!` the never type | 5 + 2 |
| Macros | `vec![]`, `format!`, `json!`, `dbg!`, `todo!()`: the `!` means “expands to code” | many |
| Strings | `&str` vs `String`, `"…".to_string()`, `r#"…"#` raw strings | many |

Not in Shipyard but common in other Rust code (shown with a small example, marked “you'll see this elsewhere”):
`where` clauses, `impl<T>`, `Box<dyn Trait>`, `Arc<Mutex<T>>`, associated types (`type Item`), labelled loops
(`'outer: loop`), `let x = loop { break value; }`, `..Default::default()`, `@` bindings, `ref`.

### 3.2 More decoded snippets

Grow from 3 to about 12 real snippets, picked so that together they cover every row above at least once:

1. A model with `#[model]`, derives and a factory (`src/models/task.rs`)
2. A handler with extractors, `?` and `let … else` (`src/http/handlers/`)
3. A policy (`impl` blocks, `Self`, `match` on roles)
4. A route file (closures, `::<T>`, method chains)
5. A query building chain with `.iter().map(…).collect::<Vec<_>>()`
6. A job or listener with `async move` and `task::spawn`
7. A test with `#[laravel::test]`, `.await` chains and assertions
8. A migration or config struct (`const`, `Default`, `Option` fields)
9. An error type with `impl From<…>` and how `?` uses it

Each snippet: groups (“signature”, “body”, “return”), a **“what would PHP look like”** toggle, and a **“hide notes and
try”** mode where you say what each part means before revealing it.

### 3.3 Symbols table split

Split the 22 symbols into **“Only in Rust”** (`?`, `&`/`&mut`, `'a`, `::<T>`, `!` macro, `#[…]`, `|x|`, `=>`, `..`,
`()`, `dyn`, `impl`) and **“Looks familiar, means something slightly different”** (`::`, `.`, `;`, `->`, `*`, `_`,
`x: T`). Each row links to its “Only in Rust” entry.

### 3.4 Line explainer anywhere

On any code block in the app (lessons, reference, code drawer), a **symbol chips** row detects the Rust-only marks
in that snippet (`&`, `&mut`, `?`, `.await`, `'a`, `::<`, `name!`, `|x|`, `move`, `dyn`, `impl`, `#[…]`, `let … else`,
`if let`) and links each to its entry. This is the handoff's “code drawer symbol chips” item, built on 3.1.

## Phase 4. Progress and review ✅

> Done. `learn/progress.ts` stores status, confidence, a teach-back note and the last day seen per lesson
> (`shipyard.progress`, migrated from the old finished list). A mastered lesson with confidence ≤ 3, or unseen for 7 days,
> becomes Review needed. The index has a progress bar, “Continue where you left off”, a “Review due” callout, a Review
> practice tab (recall + predictions, shuffle, reveal/hide all, filter by lesson) and “Copy as session note”.

1. **Per-lesson status:** Not started, Learning, Review needed, Mastered. Confidence 1–5. A **teach-it-back** box: write
   the lesson's idea from memory in 3 sentences. Stored in localStorage (`shipyard.progress`), replacing
   `shipyard.lessons` (migrate the old finished list to Mastered).
2. **Review due:** a Mastered lesson with confidence ≤ 3, or not seen for 7 days, becomes Review needed.
3. **Course index:** progress bar, a “Continue where you left off” card (last lesson and tab), a “Review due” callout.
4. **Review practice tab:** every lesson's recall questions and predictions together, shuffled, with Reveal / Hide all
   and a filter by lesson.
5. **Copy as session note:** copies status, confidence and teach-back notes as Markdown, to paste to a tutor agent or
   keep.

## Phase 5. Navigation ✅

> Done. Tabs live in `?tab=` on the index and lesson pages; lesson search, status filters and a ★ reader track filter;
> a sticky “On this page” list; an “All lessons” sheet on small screens; Alt+←/→; “Mark mastered & next”; copy buttons.

1. Course index tabs in the URL (`?tab=lessons|syntax|reference|review`); lesson tabs too
   (`/rust/ownership?tab=predict`) so links can point to a step.
2. Lesson search and status filters (All, Not started, In progress, Review needed, Mastered).
3. **Reader track ★:** mark Syntax, How a program runs, Ownership, Errors, Async (and the new Modules lesson) as
   enough to read Shipyard. A filter on the index replaces the “short on time” sentence.
4. Lesson page: a sticky **On this page** outline on wide screens; an **All lessons** sheet on small screens.
5. `Alt+←` / `Alt+→` for previous and next lesson. A **Mark mastered & next** button.
6. A **copy** button on every code block (`Code.tsx`).

## Phase 6. Linking the language and the framework ✅

> Done. `learn/hubLinks.ts` maps 70 hub topics to lessons (chips in the hub’s code drawer, “Where the app uses it” on
> each lesson). Three code tours at `/rust/tours`: open a task, upload an attachment, a background export.

1. **Hub ↔ lesson links.** Each topic in `registry.ts` gets `lessons: LessonId[]` (“this relies on Ownership and
   Errors”), shown as chips on `/learn`. Each lesson lists the hub topics that use it. A script checks every id exists.
2. **Code tours.** Guided walks through one real request, stop by stop, with a question at each stop and the answer
   hidden until revealed:
   - *Open a task:* route → auth middleware → `Tasks::show` handler → `Task` model query → policy → Inertia response
   - *Upload an attachment:* route → validation (`Valid<T>`) → storage → event → listener → notification
   - *Background job:* dispatch → queue → job `handle` → retries and failure
   Route `/rust/tours/{id}`, data in `resources/js/learn/tours.ts`, anchors checked by the Phase 2 script.

## Phase 7. New lessons ✅

> Done. Six lessons in `learn/course-more.ts` with checked predictions, broken code and exercises in `learn-rust/`.
> The course has 15 lessons in five parts; the `module`, `macro`, `attribute`, `iterator` and `closure` concepts moved
> to their new lessons.

The current nine stay. Add these, each with the same four tabs, checked predictions and practice files. Placement in
brackets.

1. **Modules, crates and Cargo** [Read it, after Syntax]: `mod`, `use`, `pub` and `pub(crate)`, the crate as the
   privacy boundary, `Cargo.toml` and `Cargo.lock` vs `composer.json`/`composer.lock`, features, workspaces (this app
   plus `learn-rust`), editions, `cargo check` / `clippy` / `fmt`. Shipyard's `src/` tree as the example.
2. **Iterators and closures** [Who owns what, after Ownership]: lazy vs `array_map`/`Array.map`, adapters, `collect`
   into `Vec`, `HashMap`, `Result<Vec<_>, _>`, `Fn` / `FnMut` / `FnOnce`, `move`. Uses the 16 `.iter()…collect` chains
   in `src/`.
3. **Macros (reading only)** [Design with types]: the `!`, `macro_rules!` at reading level, derive and attribute macros
   (`#[model]`, `#[laravel::test]`), and `cargo expand` to see what they generate.
4. **Idiomatic Rust** [Design with types, last]: newtypes, builders, `From`/`Into`/`TryFrom`, making illegal states
   unrepresentable, naming (`as_`, `to_`, `into_`, `is_`, `try_`), what clippy pushes you towards.
5. **Testing** [new part “Check it”]: `#[test]`, `#[cfg(test)]` modules, integration tests in `tests/`,
   `#[laravel::test]`, assertions, table tests with arrays of cases.
6. **Reading an unfamiliar codebase** [Check it, last]: start at `Cargo.toml`, then `main.rs`/`lib.rs`, read the types
   before the functions, docs.rs, rust-analyzer's “go to definition” and inlay hints. A walk through a crate you didn't
   write (the `laravel-rust` crate).

This brings the course to 15 lessons. Update `outline.ts`, `LESSONS` in `src/routes/web.rs`, the tests in
`tests/auth.rs`, and `learn-rust/README.md` together.

## Phase 8. Reference upgrades ✅

> Done. 25 compiler messages with codes, searchable, each linked to its lesson (`rustc --explain` checks every code).
> Every lesson has an “In production” story with “When you review code, ask…” (`learn/stories.ts`).

1. **Compiler messages, searchable:** error code, plain meaning, usual fix, the lesson it belongs to. Filter by text or
   code. Start with every code used in the course plus the common ones (E0382, E0499, E0502, E0505, E0507, E0515,
   E0597, E0716, E0277, E0308, E0599, E0425, E0433, E0061).
2. **Failure stories:** each lesson gains one concrete production story (“a job holds a lock across `.await`; under
   load every request waits”) and a **When you review code, ask…** list.

## Extra ideas (optional, pick any) ✅

> Done: “Explain a line from anywhere”, symbol flash cards and the three-week plan. “Spot the difference” already
> exists as the code pairs on `/compare`. The visual browser pass is still to do.

- **“Explain this line” paste box:** paste any Rust line; the chips from 3.4 plus the tutor prompt pre-filled with it.
- **Spot the difference:** the same Shipyard handler in PHP Laravel and Rust, line by line (uses `codePairs`).
- **Flash mode for symbols:** show a symbol, say what it means, reveal.
- **Weekly plan:** a suggested order over 3 weeks at 30 minutes a day, with the reader track first.
- **Dark-mode check of the diagrams** and a visual pass in the browser (not done yet for the current round).

## Order and size

| Phase | Size | Depends on |
|---|---|---|
| 1 Correctness | S–M | — |
| 2 Checked answers | M | 1 |
| 3 Rust-only syntax | L | 2 (decoder check) |
| 4 Progress and review | M | — |
| 5 Navigation | M | 4 (filters use status) |
| 6 Hub links and tours | M | 2 (anchor check) |
| 7 New lessons | L | 2, 3 |
| 8 Reference upgrades | S | 7 |

Suggested first slice: Phases 1, 2 and 3. They make the content trustworthy and give you the syntax help you asked for.

## Done when

- `npm run check:learning`, `npm run check`, `npm run types:check`, `cargo clippy --all-targets -- -D warnings` and
  `cargo test` (app and `learn-rust` solutions) pass, in CI too.
- Every prediction, broken snippet, decoder snippet and ref is checked by a script, not by prose.
- Every Rust-only construct used in `src/` has an entry in “Only in Rust” with a real Shipyard line.
- Pages checked in a browser, light and dark, desktop and phone width.
