# Rust exercises

Practice for the **Learn Rust** lessons (`/rust` in the app). There is no Laravel here, so it compiles in seconds.

Each lesson has two files in `tests/`:

- `<lesson>.rs` compiles. Replace each `todo!()` until its tests pass. The variables inside `todo!` only keep the compiler from calling them unused.
- `<lesson>_fix.rs` doesn't compile. Read the errors and fix the code.

Run one file at a time, from this folder:

```sh
cargo test --test syntax
cargo test --test syntax_fix
```

A plain `cargo test` fails until every `_fix` file compiles.

| Lesson | Files |
|---|---|
| 1. Syntax | `syntax`, `syntax_fix` |
| 2. How a program runs | `running`, `running_fix` |
| 3. Values and memory | `memory`, `memory_fix` |
| 4. Ownership and borrowing | `ownership`, `ownership_fix` |
| 5. Lifetimes | `lifetimes`, `lifetimes_fix` |
| 6. Types as design | `types`, `types_fix` |
| 7. Errors as values | `errors`, `errors_fix` |
| 8. Traits and generics | `traits`, `traits_fix` |
| 9. Async and shared state | `async`, `async_fix` |

## How to get unstuck

1. Read the whole message, including `help:`. Then run `rustc --explain E0382` with the code it shows.
2. Draw the stack and the heap. Who owns the value on this line?
3. After about 15 minutes, ask an agent for a *question*, not for the answer. Each lesson page has a prompt to copy.
4. Compare with `solutions/<file>.rs` only when yours passes, or after a real attempt. To check that the solutions work: `cargo test --test 'solution_*'`.

To start a file again: `git restore tests/<file>.rs`.
