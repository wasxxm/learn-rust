# Lesson 09: Modules and Crates -- Organizing Your Code

## What you'll learn
- How Rust organizes code into modules, crates, and packages
- The file system conventions for modules
- Visibility rules (pub and private)
- How to use external crates from crates.io
- Paths, imports, and re-exports

---

## The Big Picture

**Analogy: Think of your code as a company. Modules are departments -- engineering, marketing, finance. Each department has internal documents that outsiders can't see unless explicitly shared. A crate is a separate company entirely. A package is the legal entity that holds one or more companies (crates) together under one Cargo.toml.**

Coming from Python: a module is like a Python module (a .py file or package directory). A crate is like an installable Python package. Cargo.toml is like pyproject.toml or setup.py.

---

## Modules with `mod`

A module is a namespace. It groups related code together.

```rust
// Everything inside mod garden { } is in the garden module
mod garden {
    pub fn plant_seed() {
        println!("Planting a seed");
    }

    fn water() {
        // Private -- only code inside garden can call this
        println!("Watering");
    }

    pub mod vegetables {
        pub fn harvest() {
            println!("Harvesting veggies");
        }
    }
}

fn main() {
    garden::plant_seed();
    garden::vegetables::harvest();
    // garden::water(); // ERROR! water is private
}
```

### Visibility -- Private by Default

**Analogy: Every department's internal memos are confidential by default. You have to explicitly stamp "PUBLIC" on anything you want other departments to see.**

In Rust, everything is private unless you add `pub`. This is the opposite of Python where everything is public by convention.

```rust
mod accounting {
    pub struct Report {
        pub title: String,     // Public field
        revenue: f64,          // Private field! Even though struct is pub
        expenses: f64,         // Private field!
    }

    impl Report {
        // Public constructor -- only way to create a Report from outside
        pub fn new(title: String, revenue: f64, expenses: f64) -> Report {
            Report { title, revenue, expenses }
        }

        pub fn profit(&self) -> f64 {
            self.revenue - self.expenses // Can access private fields here
        }
    }
}

fn main() {
    let r = accounting::Report::new("Q1".to_string(), 1000.0, 600.0);
    println!("{}: profit = {}", r.title, r.profit());
    // println!("{}", r.revenue); // ERROR! revenue is private
}
```

Key point: making a struct `pub` does NOT make its fields public. You must mark each field individually. This is very different from Python.

---

## File System Mapping

When your project grows, you move modules into separate files. Rust has two conventions for this.

Say you have a module called `garden`. Rust looks for it in one of two places:

**Modern convention (preferred):**
```
src/
  main.rs       (or lib.rs)
  garden.rs     <- module code goes here
  garden/       <- submodules go in this directory
    vegetables.rs
```

**Legacy convention:**
```
src/
  main.rs
  garden/
    mod.rs          <- module code goes here
    vegetables.rs
```

Both work. The modern convention (garden.rs + garden/ directory) is preferred for new code because you don't end up with ten files all named mod.rs in your editor tabs.

### Example: Splitting Into Files

**src/main.rs:**
```rust
mod garden; // Tells Rust to look for src/garden.rs

fn main() {
    garden::plant_seed();
    garden::vegetables::harvest();
}
```

**src/garden.rs:**
```rust
pub mod vegetables; // Tells Rust to look for src/garden/vegetables.rs

pub fn plant_seed() {
    println!("Planting a seed");
}
```

**src/garden/vegetables.rs:**
```rust
pub fn harvest() {
    println!("Harvesting veggies");
}
```

Coming from Python: `mod garden;` is like `import garden`. The file system structure maps to the module hierarchy, similar to Python packages with `__init__.py`.

---

## Paths -- Finding Your Way Around

Rust has two kinds of paths to reach items in modules.

**Absolute paths** start from the crate root with `crate::`:
```rust
crate::garden::vegetables::harvest();
```

**Relative paths** start from the current module:
```rust
// From inside the garden module:
vegetables::harvest();       // Go into child module
self::plant_seed();          // Explicit current module
super::some_function();      // Go up to parent module
```

**Analogy: `crate::` is like a full street address. `super::` is like saying "go up one floor." `self::` is like saying "in this room."**

```rust
mod outer {
    pub fn hello() {
        println!("Hello from outer");
    }

    pub mod inner {
        pub fn call_parent() {
            super::hello(); // Go up one level
        }

        pub fn call_self() {
            self::helper(); // Same module, explicit
        }

        fn helper() {
            println!("Inner helper");
        }
    }
}
```

---

## The `use` Keyword -- Bringing Things Into Scope

Typing full paths gets tedious. `use` creates shortcuts.

```rust
use std::collections::HashMap;

fn main() {
    // Instead of std::collections::HashMap::new()
    let mut map = HashMap::new();
    map.insert("key", "value");
}
```

Coming from Python: `use std::collections::HashMap` is like `from collections import HashMap`.

### Nested use for Cleaner Imports

```rust
// Instead of:
use std::io;
use std::io::Write;
use std::collections::HashMap;

// You can write:
use std::{io, io::Write, collections::HashMap};
```

### The Glob Operator

```rust
use std::collections::*; // Import everything -- use sparingly
```

This is like Python's `from module import *`. It makes it hard to tell where things come from. Avoid it except in test modules or preludes.

### Idiomatic Conventions

For functions, import the parent module:
```rust
use std::io;
io::stdin(); // Clear where stdin comes from
```

For structs, enums, and other items, import the item directly:
```rust
use std::collections::HashMap;
let map = HashMap::new(); // Everyone knows what HashMap is
```

---

## Re-exporting with `pub use`

Sometimes you want to expose something from a submodule at a higher level so users don't need to know your internal structure.

```rust
// In src/lib.rs
mod internal {
    pub fn useful_function() {
        println!("I'm useful!");
    }
}

// Re-export so users can call my_crate::useful_function()
// instead of my_crate::internal::useful_function()
pub use internal::useful_function;
```

This is like Python's pattern of importing things in `__init__.py` to flatten the public API.

---

## Crates and Packages

**A package** is what Cargo creates. It has a Cargo.toml and contains one or more crates.

**A crate** is a compilation unit. There are two kinds:
- **Binary crate**: has a `main()` function, produces an executable. Lives in `src/main.rs`.
- **Library crate**: no `main()`, produces code others can use. Lives in `src/lib.rs`.

A package can have one library crate and multiple binary crates.

```
my_project/
  Cargo.toml
  src/
    main.rs      <- binary crate (the executable)
    lib.rs       <- library crate (the reusable code)
    bin/
      tool1.rs   <- another binary crate
      tool2.rs   <- another binary crate
```

### Adding External Crates

Edit your Cargo.toml:
```toml
[dependencies]
serde = "1.0"
serde_json = "1.0"
rand = "0.8"
```

Then use them in your code:
```rust
use serde::{Serialize, Deserialize};
use rand::Rng;

fn main() {
    let mut rng = rand::thread_rng();
    let n: u32 = rng.gen_range(1..=100);
    println!("Random number: {}", n);
}
```

Cargo downloads and compiles dependencies automatically. No `pip install` needed -- just add to Cargo.toml and build.

### Popular Crates to Know

- **serde** + **serde_json**: serialization/deserialization (like Python's json module but way more powerful)
- **tokio**: async runtime (like Python's asyncio)
- **reqwest**: HTTP client (like Python's requests)
- **clap**: command-line argument parsing (like Python's argparse)
- **anyhow**: simplified error handling for applications
- **thiserror**: derive macros for custom error types in libraries
- **tracing**: structured logging

### Workspaces

For large projects with multiple related crates, a workspace lets them share a single target directory and Cargo.lock.

```toml
# Root Cargo.toml
[workspace]
members = [
    "core",
    "cli",
    "server",
]
```

Each member is its own crate with its own Cargo.toml. Think of it like a monorepo.

---

## Common Mistakes

### 1. Circular Dependencies Between Modules

Module A uses something from B, and B uses something from A. Rust won't allow circular crate dependencies. Within a single crate, you can have modules reference each other, but the dependency graph between crates must be a DAG (no cycles).

### 2. Forgetting `pub` on Nested Items

```rust
pub mod my_module {
    // This struct is public...
    pub struct Config {
        name: String, // ...but this field is private!
    }
}

// Outside: can't create Config because fields are private
// let c = my_module::Config { name: "hi".to_string() }; // ERROR
```

### 3. Wrong Module File Paths

If you declare `mod database;` in `src/main.rs`, Rust looks for `src/database.rs` or `src/database/mod.rs`. Not `src/db.rs`. Not `database.rs` in the project root. The file name must match the module name exactly.

### 4. Forgetting to Declare Submodules

Just creating a file isn't enough. You must declare it with `mod`:
```rust
// src/main.rs
mod utils; // Without this line, src/utils.rs is invisible
```

---

## Exercises

**Exercise 1: Module Split**
Create a project with a `math` module containing two submodules: `basic` (with add, subtract functions) and `advanced` (with power, factorial functions). Call all four functions from main. Use separate files for each module.

**Exercise 2: Visibility Practice**
Create a `bank` module with an `Account` struct. Make the struct public but keep the `balance` field private. Provide `pub fn new(initial: f64) -> Account`, `pub fn deposit(&mut self, amount: f64)`, `pub fn balance(&self) -> f64`. Verify you can't directly access the balance field from main.

**Exercise 3: Use an External Crate**
Add the `rand` crate to a project. Write a program that generates 5 random numbers between 1 and 100, stores them in a Vec, sorts them, and prints the result.

**Exercise 4: Re-export Practice**
Create a library crate with internal modules `parsers::json` and `parsers::csv`. Each has a `parse()` function. Use `pub use` in your lib.rs to re-export both as `my_crate::parse_json` and `my_crate::parse_csv` so users don't need to know about the `parsers` module.
