# Lesson 00: Setup and Cargo

## What you'll learn
- How to install Rust the right way
- The difference between rustc and cargo
- How to create, build, and run a Rust project
- What Cargo.toml does (and how it compares to Python's packaging)
- Your first Rust program, dissected line by line

---

## Installing Rust with rustup

Do not install Rust through apt, brew, or any system package manager. Use rustup instead.

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

Why rustup and not brew/apt? Because rustup is Rust's official toolchain manager. It lets you switch between stable, beta, and nightly versions. It updates itself. It manages everything in one place. Think of it like pyenv for Python -- you would not install Python through apt if you need control over versions.

After install, verify:

```bash
rustc --version
cargo --version
```

You should see version numbers for both. If not, restart your terminal or run `source $HOME/.cargo/env`.

### What rustup gives you

- `rustc` -- the Rust compiler
- `cargo` -- the build tool and package manager
- `rustup` itself -- to manage Rust versions and components
- `rustfmt` -- code formatter (like black for Python)
- `clippy` -- linter (like pylint/flake8)

---

## rustc vs cargo

Here is the key analogy. `rustc` is the engine. `cargo` is the car.

You can use `rustc` directly to compile a single file:

```bash
rustc main.rs
./main
```

But nobody does this for real projects. It is like running `python3 script.py` for a one-off script vs using a proper project structure with pip and pyproject.toml.

`cargo` wraps `rustc` and adds project structure, dependency management, building, testing, and more. You will use cargo for everything.

---

## Creating a project with cargo

```bash
cargo new hello_rust
cd hello_rust
```

This creates:

```
hello_rust/
  Cargo.toml
  src/
    main.rs
```

Coming from Python, this is like running `mkdir myproject && cd myproject && touch pyproject.toml && mkdir src`. But cargo does it all in one command and sets up the right structure.

Look at the generated `src/main.rs`:

```rust
fn main() {
    println!("Hello, world!");
}
```

That is your starter program. Let's break it down in a moment.

---

## The cargo commands you need

### cargo build

Compiles your project. The binary goes into `target/debug/`.

```bash
cargo build
```

This is like... well, Python does not have a build step. That is one of the big differences. Rust compiles to a native binary. No interpreter needed to run it.

### cargo run

Builds AND runs in one step. This is what you will use most.

```bash
cargo run
```

Output:
```
   Compiling hello_rust v0.1.0 (/path/to/hello_rust)
    Finished dev [unoptimized + debuginfo] target(s)
     Running `target/debug/hello_rust`
Hello, world!
```

### cargo check

Checks your code for errors WITHOUT producing a binary. Much faster than `cargo build`.

```bash
cargo check
```

Use this constantly while writing code. It catches errors fast without the overhead of full compilation. Think of it like running `python -m py_compile yourfile.py` but way more thorough because Rust's compiler catches so much more.

### cargo build --release

Builds with optimizations turned on. Slower to compile, faster to run. The binary goes into `target/release/`.

```bash
cargo build --release
```

Use this when you want to ship or benchmark. Never for development.

---

## Cargo.toml explained

Open `Cargo.toml`:

```toml
[package]
name = "hello_rust"
version = "0.1.0"
edition = "2021"

[dependencies]
```

Coming from Python, this is your `pyproject.toml` or `setup.py` + `requirements.txt` combined.

- `[package]` -- metadata about your project
- `name` -- your project name
- `version` -- follows semver (major.minor.patch)
- `edition` -- which Rust edition to use (2021 is current, 2024 is the newest). Editions are mostly backwards-compatible -- crates using different editions can depend on each other without issue. The edition controls which syntax features are available in your code, not whether libraries are compatible
- `[dependencies]` -- where you list external crates (Rust's word for packages/libraries)

Adding a dependency looks like:

```toml
[dependencies]
serde = "1.0"
rand = "0.8"
```

This is like adding `serde==1.0` to your `requirements.txt`. When you run `cargo build`, cargo downloads and compiles the dependencies automatically. No separate `pip install` step.

Rust packages live on [crates.io](https://crates.io), which is like PyPI for Rust.

---

## Hello World dissected

```rust
fn main() {
    println!("Hello, world!");
}
```

Line by line:

**`fn main()`** -- `fn` declares a function. `main` is the entry point, just like `if __name__ == "__main__"` in Python but mandatory and explicit. Every Rust binary needs a `main` function.

**`println!("Hello, world!");`** -- This prints to stdout with a newline. But notice the `!` after `println`. That exclamation mark means this is a macro, not a regular function. For now, just know that macros are special -- they can do things regular functions cannot, like accepting a variable number of arguments. You will understand macros later. Just remember: if it has `!`, it is a macro.

**The curly braces** -- Rust uses `{}` for blocks, not indentation. Coming from Python, this is the biggest visual difference.

**The semicolon** -- Statements end with `;`. This will matter a lot later when we talk about expressions vs statements.

---

## Cargo commands cheat sheet

| Command | What it does | Python equivalent |
|---|---|---|
| `cargo new myproject` | Create new project | `mkdir myproject` + setup |
| `cargo build` | Compile | No equivalent (interpreted) |
| `cargo run` | Compile + run | `python main.py` |
| `cargo check` | Check for errors, no binary | `python -m py_compile` |
| `cargo build --release` | Optimized build | No equivalent |
| `cargo test` | Run tests | `pytest` |
| `cargo fmt` | Format code | `black .` |
| `cargo clippy` | Lint | `flake8` / `pylint` |
| `cargo doc --open` | Generate docs | `sphinx` |
| `cargo add serde` | Add dependency | `pip install serde` |

---

## Common Mistakes

**Forgetting to be in the project directory.** Cargo commands must be run from the directory containing `Cargo.toml`, or a subdirectory of it. If you see "could not find Cargo.toml", you are in the wrong place.

**Editing files in target/.** Never touch anything in the `target/` directory. That is all generated by cargo. If things get weird, delete it: `cargo clean`.

**Thinking cargo run recompiles every time.** It does not. Cargo only recompiles if your source code changed. This is smart incremental compilation.

---

## Exercises

**Exercise 1:** Install Rust using rustup if you have not already. Run `rustc --version` and `cargo --version`. Confirm both work.

**Exercise 2:** Create a new project called `greeting`. Modify `src/main.rs` to print your name instead of "Hello, world!". Use `cargo run` to see the output.

**Exercise 3:** In your greeting project, introduce a typo on purpose -- remove a semicolon or misspell `println`. Run `cargo check` and read the error message. Rust's compiler errors are famously helpful. Get used to reading them.

**Exercise 4:** Add this line before your println: `let name = "Waseem";` and change your println to `println!("Hello, {}!", name);`. The `{}` is a placeholder, like Python's `f"Hello, {name}"`. Run it.

**Exercise 5:** Run `cargo fmt` on your project. Then run `cargo clippy`. Read any suggestions it gives. These two tools will become your best friends.
