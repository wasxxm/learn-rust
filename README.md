# Learn Rust from Scratch

A complete 23-lesson Rust curriculum for experienced programmers. If you know Python, JavaScript, or any other language and want to learn Rust properly, start here.

Every lesson includes real-world analogies, Python comparisons, runnable code examples, common mistakes, and hands-on exercises. All code examples have been compiled and tested against Rust 1.92+.

## What Makes This Different

- **Written for programmers, not beginners.** No "what is a variable" padding. You already know how to code. This teaches you what Rust does differently and why.
- **Python comparisons throughout.** Every new concept is anchored to something you already know. Ownership is explained through physical analogies, not academic jargon.
- **Every code example compiles and runs.** Output comments in the code match actual program output. Intentionally broken examples are clearly marked.
- **Common mistakes in every lesson.** The traps Rust beginners fall into, with explanations of why they happen and how to fix them.
- **Exercises that build skill.** 3-5 exercises per lesson, progressing from basic to challenging.

## Curriculum

### Part 1: Foundations

| Lesson | Topic | What You Learn |
|--------|-------|----------------|
| [00](00-setup-and-cargo.md) | Setup and Cargo | Install Rust, create projects, Cargo commands |
| [01](01-variables-and-types.md) | Variables and Types | let, mut, integers, floats, tuples, arrays, shadowing |
| [02](02-functions-and-control-flow.md) | Functions and Control Flow | Expressions vs statements, if/else, loops, match |
| [03](03-ownership.md) | Ownership | Stack vs heap, move semantics, Clone, Copy |
| [03a](03a-memory-and-safety.md) | How Memory Really Works | Hardware memory, exploit anatomy, why GC isn't enough |
| [04](04-borrowing-and-references.md) | Borrowing and References | References, the borrow checker, slices |

### Part 2: Structuring Code

| Lesson | Topic | What You Learn |
|--------|-------|----------------|
| [05](05-structs-and-methods.md) | Structs and Methods | Defining structs, impl blocks, methods, ::new |
| [06](06-enums-and-pattern-matching.md) | Enums and Pattern Matching | Algebraic types, Option, match, if let, let else |
| [07](07-error-handling.md) | Error Handling | panic!, Result, the ? operator, anyhow, thiserror |
| [08](08-collections.md) | Collections | Vec, String, HashMap, ownership in collections |
| [09](09-modules-and-crates.md) | Modules and Crates | Code organization, visibility, use, external crates |

### Part 3: Abstractions

| Lesson | Topic | What You Learn |
|--------|-------|----------------|
| [10](10-generics.md) | Generics | Generic functions/structs, monomorphization, turbofish |
| [11](11-traits.md) | Traits | Trait bounds, static vs dynamic dispatch, std traits |
| [12](12-lifetimes.md) | Lifetimes | Annotations, elision rules, lifetimes in structs |
| [13](13-closures-and-iterators.md) | Closures and Iterators | Fn traits, iterator chains, zero-cost abstractions |

### Part 4: Advanced

| Lesson | Topic | What You Learn |
|--------|-------|----------------|
| [14](14-smart-pointers.md) | Smart Pointers | Box, Rc, RefCell, Arc, Deref, Drop |
| [15](15-concurrency.md) | Concurrency | Threads, channels, Mutex, Arc, Send/Sync |
| [16](16-async-await.md) | Async/Await | Futures, tokio, spawn, join!, select! |
| [17](17-strings-deep-dive.md) | Strings Deep Dive | String vs &str, UTF-8, Cow, OsString |
| [18](18-unsafe-rust.md) | Unsafe Rust | The 5 superpowers, raw pointers, FFI |
| [19](19-macros.md) | Macros | macro_rules!, procedural macros, derive |

### Part 5: Practical

| Lesson | Topic | What You Learn |
|--------|-------|----------------|
| [20](20-testing.md) | Testing | Unit tests, integration tests, doc tests |
| [21](21-common-patterns.md) | Common Patterns | Builder, Newtype, Type State, RAII, From/Into |
| [22](22-project-cli-tool.md) | Project: CLI Tool | Build a mini grep from scratch |

## How to Use

Start from lesson 00 and go in order. Each lesson builds on the previous ones.

Lessons 03 (Ownership), 04 (Borrowing), and 12 (Lifetimes) are the hardest. Take extra time on those -- they are what make Rust unique.

Run all code examples yourself. Do the exercises. Fight the compiler. That struggle is where the learning happens.

### Reading in the Browser

The repo includes a web UI for reading lessons with syntax highlighting. No build tools needed.

```bash
git clone https://github.com/wasxxm/learn-rust.git
cd learn-rust
python3 -m http.server 8765
```

Then open [http://localhost:8765/web-ui/](http://localhost:8765/web-ui/) in your browser.

### Reading on GitHub

All lessons are markdown files in the root directory. GitHub renders them with syntax highlighting. Just click any lesson link above.

## Prerequisites

- Experience with at least one programming language (Python, JavaScript, Go, Java, etc.)
- Rust installed via [rustup](https://rustup.rs/)
- A terminal and a text editor

## Contributing

Found a bug in a code example? An explanation that could be clearer? Open an issue or submit a PR. Every code example in this repo has been compiled and tested, so please verify your changes compile before submitting.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
