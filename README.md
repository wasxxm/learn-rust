# Learn Rust - Complete Curriculum

A comprehensive Rust course for programmers with experience in other languages.
Every lesson includes real-world analogies, Python comparisons, runnable code examples,
common mistakes, and exercises.

## Part 1: Foundations

- [00 - Setup & Cargo](00-setup-and-cargo.md) -- Install Rust, understand Cargo, Hello World
- [01 - Variables & Types](01-variables-and-types.md) -- let, mut, scalars, tuples, arrays, shadowing
- [02 - Functions & Control Flow](02-functions-and-control-flow.md) -- Expressions vs statements, if/else, loops, match
- [03 - Ownership](03-ownership.md) -- THE core concept: stack vs heap, move semantics, Clone, Copy
- [04 - Borrowing & References](04-borrowing-and-references.md) -- References, mutable borrows, the borrow checker, slices

## Part 2: Structuring Code

- [05 - Structs & Methods](05-structs-and-methods.md) -- Defining structs, impl blocks, methods, associated functions
- [06 - Enums & Pattern Matching](06-enums-and-pattern-matching.md) -- Algebraic data types, Option, match, if let
- [07 - Error Handling](07-error-handling.md) -- panic!, Result, the ? operator, custom errors
- [08 - Collections](08-collections.md) -- Vec, String, HashMap, ownership in collections
- [09 - Modules & Crates](09-modules-and-crates.md) -- Code organization, visibility, use, external crates

## Part 3: Abstractions

- [10 - Generics](10-generics.md) -- Generic functions/structs/enums, monomorphization, turbofish
- [11 - Traits](11-traits.md) -- Defining traits, bounds, static vs dynamic dispatch, std traits
- [12 - Lifetimes](12-lifetimes.md) -- Lifetime annotations, elision rules, lifetimes in structs
- [13 - Closures & Iterators](13-closures-and-iterators.md) -- Fn traits, iterator adaptors, zero-cost abstractions

## Part 4: Advanced

- [14 - Smart Pointers](14-smart-pointers.md) -- Box, Rc, RefCell, Arc, Deref, Drop
- [15 - Concurrency](15-concurrency.md) -- Threads, channels, Mutex, Send/Sync
- [16 - Async/Await](16-async-await.md) -- Futures, tokio, spawn, join/select
- [17 - Strings Deep Dive](17-strings-deep-dive.md) -- String vs &str, UTF-8, slicing, other string types
- [18 - Unsafe Rust](18-unsafe-rust.md) -- The 5 superpowers, raw pointers, FFI
- [19 - Macros](19-macros.md) -- macro_rules!, procedural macros, derive

## Part 5: Practical

- [20 - Testing](20-testing.md) -- Unit tests, integration tests, doc tests, cargo test
- [21 - Common Patterns](21-common-patterns.md) -- Builder, Newtype, Type State, RAII, Cow, From/Into
- [22 - Project: CLI Tool](22-project-cli-tool.md) -- Build a mini grep from scratch

## How to Use

Start from lesson 00 and go in order. Each lesson builds on the previous ones.
Lessons 03 (Ownership), 04 (Borrowing), and 12 (Lifetimes) are the hardest.
Take extra time on those -- they are what make Rust unique.

Run all code examples yourself. Do the exercises. Fight the compiler.
That struggle is where the learning happens.
