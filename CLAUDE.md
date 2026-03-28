# Rust Learning Curriculum

## Project Overview

This is a complete Rust programming curriculum with 24 lessons (00-22 plus 03a) written as markdown files. Target audience is an experienced Python programmer learning Rust from scratch. Each lesson has real-world analogies, Python comparisons, runnable code examples, common mistakes, and exercises.

## Structure

- Lesson files: `00-setup-and-cargo.md` through `22-project-cli-tool.md` in the root directory
- `README.md`: table of contents with lessons grouped into 5 parts (Foundations, Structuring Code, Abstractions, Advanced, Practical)
- `web-ui/`: browser-based reader (HTML/CSS/JS, no build tools)

## Lesson Grouping

- Part 1 Foundations (00-04 + 03a): Setup, variables, functions, ownership, memory safety deep dive, borrowing
- Part 2 Structuring Code (05-09): Structs, enums, error handling, collections, modules
- Part 3 Abstractions (10-13): Generics, traits, lifetimes, closures/iterators
- Part 4 Advanced (14-19): Smart pointers, concurrency, async, strings, unsafe, macros
- Part 5 Practical (20-22): Testing, common patterns, CLI project

## Web UI

Run from the project root:
```
python3 -m http.server 8765
```
Then open http://localhost:8765/web-ui/

Uses marked.js and highlight.js from CDN. No npm or build step needed.

## Conventions

- Each lesson file must stay under 450 lines
- Lessons are numbered with zero-padded two-digit prefixes (00-22), with 03a as a supplementary deep dive
- Every new concept needs a real-world analogy before the code example
- Include "Common Mistakes" section in every lesson
- Include 3-5 exercises at the end of every lesson
- No emojis in lesson content
- Web UI files (web-ui/) must also stay under 450 lines each; split into separate files if needed
