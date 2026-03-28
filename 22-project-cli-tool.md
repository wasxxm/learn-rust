# Lesson 22: Project -- Build a CLI Tool

**What you'll learn:**
- How to build a real command-line tool from scratch
- Tying together structs, enums, error handling, modules, traits, iterators, and testing
- Practical Rust project structure and workflow
- Where to go next after this course

---

## Time to Build Something Real

We are building minigrep -- a command-line tool that searches through files for a pattern. Like a simplified version of grep. This project uses almost everything you have learned: structs, enums, error handling, modules, iterators, traits, and testing.

---

## Step 1: Project Setup

```bash
cargo new minigrep
cd minigrep
```

This gives you `src/main.rs` and `Cargo.toml`. We will split the code into `src/main.rs` (entry point) and `src/lib.rs` (all the logic).

**Why split?** The `main.rs` should be thin. Just parse arguments, call into the library, and handle exit codes. All the testable logic lives in `lib.rs`. This pattern shows up in every serious Rust project.

---

## Step 2: The Config Struct

First, define what the tool needs to run.

```rust
// src/lib.rs

use std::env;
use std::error::Error;
use std::fs;

pub struct Config {
    pub query: String,
    pub filename: String,
    pub case_sensitive: bool,
}

impl Config {
    pub fn new(args: &[String]) -> Result<Config, &'static str> {
        if args.len() < 3 {
            return Err("Usage: minigrep <query> <filename>");
        }

        let query = args[1].clone();
        let filename = args[2].clone();
        let case_sensitive = env::var("CASE_INSENSITIVE").is_err();

        Ok(Config {
            query,
            filename,
            case_sensitive,
        })
    }
}
```

Arguments come from `std::env::args()`. The `CASE_INSENSITIVE` environment variable controls case sensitivity. If the variable is set to anything, search is case-insensitive.

For real CLI tools, use the `clap` crate. It gives you argument parsing, help text, validation, and shell completions. But for learning, manual parsing shows you what is happening.

---

## Step 3: Reading Files and Searching

```rust
// src/lib.rs (continued)

pub fn run(config: Config) -> Result<(), Box<dyn Error>> {
    let contents = fs::read_to_string(&config.filename)?;

    let results = if config.case_sensitive {
        search(&config.query, &contents)
    } else {
        search_case_insensitive(&config.query, &contents)
    };

    for line in results {
        println!("{}", line);
    }

    Ok(())
}

pub fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    contents
        .lines()
        .filter(|line| line.contains(query))
        .collect()
}

pub fn search_case_insensitive<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    let query = query.to_lowercase();
    contents
        .lines()
        .filter(|line| line.to_lowercase().contains(&query))
        .collect()
}
```

Notice the lifetime `'a` on `search`. The returned `&str` slices borrow from `contents`, not from `query`. The lifetime annotation makes this explicit. The compiler needs to know which input the output borrows from.

The iterator chain is clean: get lines, filter matches, collect into a Vec. No manual index tracking. No mutable accumulator. This is idiomatic Rust.

---

## Step 4: The Main Entry Point

```rust
// src/main.rs

use std::env;
use std::process;

use minigrep::Config;

fn main() {
    let args: Vec<String> = env::args().collect();

    let config = Config::new(&args).unwrap_or_else(|err| {
        eprintln!("Error: {}", err);
        process::exit(1);
    });

    if let Err(e) = minigrep::run(config) {
        eprintln!("Application error: {}", e);
        process::exit(1);
    }
}
```

This is the entire main function. It does three things: parse arguments, run the program, handle errors. All the real work is in `lib.rs`.

Errors go to `eprintln!` (stderr), not `println!` (stdout). This means you can redirect output to a file without error messages getting mixed in: `minigrep pattern file.txt > results.txt`.

---

## Step 5: Writing Tests

This is where the project shines. Every function in `lib.rs` is testable.

```rust
// At the bottom of src/lib.rs

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn case_sensitive() {
        let query = "duct";
        let contents = "\
Rust:
safe, fast, productive.
Pick three.
Duct tape.";

        assert_eq!(
            vec!["safe, fast, productive."],
            search(query, contents)
        );
    }

    #[test]
    fn case_insensitive() {
        let query = "rUsT";
        let contents = "\
Rust:
safe, fast, productive.
Pick three.
Trust me.";

        assert_eq!(
            vec!["Rust:", "Trust me."],
            search_case_insensitive(query, contents)
        );
    }

    #[test]
    fn no_results() {
        let query = "zebra";
        let contents = "nothing matches here";
        assert!(search(query, contents).is_empty());
    }

    #[test]
    fn config_too_few_args() {
        let args = vec!["program".to_string()];
        assert!(Config::new(&args).is_err());
    }

    #[test]
    fn config_valid_args() {
        let args = vec![
            "program".to_string(),
            "query".to_string(),
            "file.txt".to_string(),
        ];
        let config = Config::new(&args).unwrap();
        assert_eq!(config.query, "query");
        assert_eq!(config.filename, "file.txt");
    }
}
```

Run `cargo test` and all five tests pass. Each test is small, focused, and readable. You test the core search logic without touching the filesystem or command-line arguments.

---

## Step 6: Integration Tests

Create a test file to search through and test the whole pipeline.

```
minigrep/
  src/
    main.rs
    lib.rs
  tests/
    cli_test.rs
  test_data/
    poem.txt
```

`test_data/poem.txt`:

```text
I'm nobody! Who are you?
Are you nobody, too?
Then there's a pair of us - don't tell!
They'd banish us, you know.

How dreary to be somebody!
How public, like a frog
To tell your name the livelong day
To an admiring bog!
```

```rust
// tests/cli_test.rs
use minigrep::{search, search_case_insensitive};

#[test]
fn find_lines_in_poem() {
    let contents = std::fs::read_to_string("test_data/poem.txt")
        .expect("Should be able to read test file");

    let results = search("body", &contents);
    assert_eq!(results.len(), 3);  // "nobody" (twice) and "somebody"
}

#[test]
fn case_insensitive_poem() {
    let contents = std::fs::read_to_string("test_data/poem.txt")
        .expect("Should be able to read test file");

    let results = search_case_insensitive("how", &contents);
    assert_eq!(results.len(), 2);
}
```

---

## Step 7: Running the Tool

```bash
# Build and run
cargo run -- the test_data/poem.txt

# Case insensitive search
CASE_INSENSITIVE=1 cargo run -- the test_data/poem.txt

# Run tests
cargo test
```

The `--` separates cargo's arguments from your program's arguments.

---

## Step 8: Finishing Touches

For a production tool, you would add a few more things.

### Better Error Types

Replace `Box<dyn Error>` with a custom error enum for clearer error messages.

```rust
use std::fmt;
use std::io;

#[derive(Debug)]
pub enum MiniGrepError {
    InvalidArgs(String),
    FileError { filename: String, source: io::Error },
}

impl fmt::Display for MiniGrepError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            MiniGrepError::InvalidArgs(msg) => write!(f, "{}", msg),
            MiniGrepError::FileError { filename, source } => {
                write!(f, "Cannot read '{}': {}", filename, source)
            }
        }
    }
}

impl std::error::Error for MiniGrepError {}
```

### Colored Output (Mention)

The `colored` crate makes it easy to highlight matches in terminal output. Just add `colored = "2"` to your `Cargo.toml`.

### Exit Codes

Use `process::exit(1)` for errors, `process::exit(0)` for success. Unix tools communicate through exit codes and your tool should too.

---

## Putting It All Together

Your final `src/lib.rs` is the code from Steps 2, 3, and 5 combined into one file. The `Config` struct, `run` function, `search` functions, and the `#[cfg(test)]` module all live together. The `src/main.rs` from Step 4 stays thin and calls into the library.

The project structure looks like this:

```text
minigrep/
  Cargo.toml
  src/
    main.rs          # Entry point (Step 4)
    lib.rs           # All logic + unit tests (Steps 2, 3, 5)
  tests/
    cli_test.rs      # Integration tests (Step 6)
  test_data/
    poem.txt         # Test fixture
```

This is the standard pattern for Rust CLI tools. Thin binary, fat library, tests everywhere.

---

## What Next?

You have completed 23 lessons and built a working command-line tool. You know Rust's ownership model, type system, error handling, concurrency, and testing. That is a solid foundation.

### Resources to Keep Learning

**The Rust Book** (doc.rust-lang.org/book) -- The official book. You have already covered most of it through these lessons. Good for filling in details.

**Rust by Example** (doc.rust-lang.org/rust-by-example) -- Shorter, more example-heavy. Great as a quick reference.

**Rustlings** (github.com/rust-lang/rustlings) -- Small exercises that force you to fix broken code. Good for drilling syntax.

### The Crate Ecosystem

These are the crates you will reach for in real projects.

- **serde** -- Serialization and deserialization. JSON, TOML, YAML, anything. The most downloaded crate in the ecosystem.
- **tokio** -- Async runtime. If you are doing async Rust, you are probably using tokio.
- **reqwest** -- HTTP client. Built on tokio. Like Python's requests library.
- **clap** -- Command-line argument parsing. Derives argument parser from struct definitions.
- **sqlx** -- Database access. Compile-time checked SQL queries. Supports Postgres, MySQL, SQLite.
- **axum** -- Web framework. Modern, fast, built on tokio and tower.

### Community

- **Rust Discord** -- Active community with channels for beginners
- **r/rust** -- Reddit community, good for news and discussion
- **This Week in Rust** -- Weekly newsletter covering the ecosystem

### Next Project Ideas

1. **A web API with axum** -- Build a REST API with JSON endpoints, a database, and authentication. Uses serde, sqlx, tokio, and axum.

2. **A chat server** -- TCP-based chat using tokio for async networking. Multiple clients connect and broadcast messages.

3. **A file watcher** -- Monitor a directory for changes and trigger actions. Uses the notify crate. Good for understanding async events.

4. **A markdown to HTML converter** -- Parse markdown syntax and generate HTML. Good for practicing string manipulation and recursive parsing.

You have the foundation. Now build things, break things, and read other people's Rust code. That is how you get fluent.
