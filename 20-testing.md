# Lesson 20: Testing

**What you'll learn:**
- How Rust's built-in testing framework works (no external tools required)
- Writing unit tests with assert macros
- Organizing tests: unit tests, integration tests, doc tests
- Running and filtering tests with cargo test
- Making code testable with traits and generics

---

## Testing Is a First-Class Citizen

Rust has testing built into the language and toolchain. No external test framework needed. You run `cargo test` and it finds and runs every test in your project.

**Coming from Python:** Instead of pip-installing pytest, Rust has `cargo test` out of the box. Instead of putting all tests in a separate `tests/` folder, you put unit tests right next to the code they test. In the same file. Same module.

**Analogy:** Unit tests in Rust are like quality checks at each station on an assembly line. The person building the engine tests the engine right there. The person installing brakes tests the brakes right there. You do not wait until the car rolls off the line to see if the engine works.

---

## Your First Test

```rust
pub fn add(a: i32, b: i32) -> i32 {
    a + b
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_add() {
        assert_eq!(add(2, 3), 5);
    }
}
```

Run it with `cargo test`. You will see output like:

```
running 1 test
test tests::test_add ... ok
```

The key pieces:
- `#[cfg(test)]` -- this module only compiles when running tests. It is stripped from release builds.
- `mod tests` -- a regular module. Convention is to name it `tests`.
- `use super::*` -- imports everything from the parent module so your tests can access the functions.
- `#[test]` -- marks a function as a test. Cargo finds these automatically.

---

## Assert Macros

Rust gives you three assert macros. They all panic on failure, which is how a test fails.

### assert!

Checks that a value is true.

```rust
#[test]
fn test_is_positive() {
    let result = 10;
    assert!(result > 0);
    assert!(result > 0, "Expected positive, got {}", result);
}
```

The second argument is an optional custom message. Use it. Future you will thank present you.

### assert_eq! and assert_ne!

Check equality or inequality. On failure, they print both values. This is huge for debugging.

```rust
#[test]
fn test_equality() {
    let expected = 5;
    let actual = add(2, 3);
    assert_eq!(expected, actual);
    assert_ne!(expected, 0, "Should not be zero");
}
```

**Coming from Python:** `assert_eq!(a, b)` is like `assert a == b` in pytest, but Rust prints both values on failure automatically. No need for pytest's assertion rewriting magic.

---

## Testing for Panics

Sometimes correct behavior means panicking. Use `#[should_panic]`.

**Analogy:** Like a smoke detector test. You press the test button expecting it to scream. If it stays silent, the test fails.

```rust
pub fn divide(a: i32, b: i32) -> i32 {
    if b == 0 {
        panic!("Cannot divide by zero");
    }
    a / b
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    #[should_panic]
    fn test_divide_by_zero_panics() {
        divide(10, 0);
    }

    #[test]
    #[should_panic(expected = "Cannot divide by zero")]
    fn test_divide_by_zero_message() {
        divide(10, 0);
    }
}
```

The `expected` parameter checks that the panic message contains that substring. Use it. Without it, any panic passes the test -- even a panic from a completely different bug.

---

## Result-Based Tests

Tests can also return `Result`. This lets you use `?` instead of unwrapping everywhere.

```rust
#[test]
fn test_parsing() -> Result<(), Box<dyn std::error::Error>> {
    let value: i32 = "42".parse()?;
    assert_eq!(value, 42);
    Ok(())
}
```

If the function returns `Err`, the test fails. Using `Box<dyn Error>` as the error type lets you use `?` with any error type without manual conversion. This is the most common pattern for Result-based tests.

---

## Running Tests

```bash
# Run all tests
cargo test

# Run tests with "search" in the name
cargo test search

# Run a specific test
cargo test tests::test_add

# Show println output (normally captured)
cargo test -- --show-output

# Run tests on a single thread (useful for tests sharing state)
cargo test -- --test-threads=1
```

**Coming from Python:** `cargo test search` is like `pytest -k search`. The `--show-output` flag is like `pytest -s`.

---

## Test Organization

Rust has three kinds of tests. Each has its place.

### Unit Tests: Same File

Live in a `#[cfg(test)]` module inside the source file. They test internal logic. They can access private functions.

```rust
// src/lib.rs
fn internal_helper(x: i32) -> i32 {
    x * 2
}

pub fn public_function(x: i32) -> i32 {
    internal_helper(x) + 1
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_internal_helper() {
        // This works. Rust lets you test private functions.
        assert_eq!(internal_helper(5), 10);
    }

    #[test]
    fn test_public_function() {
        assert_eq!(public_function(5), 11);
    }
}
```

**Coming from Python:** In Python, testing private methods (those starting with `_`) is frowned upon. In Rust, testing private functions is normal and expected. The `#[cfg(test)]` module is inside the same module, so it has full access.

### Integration Tests: tests/ Directory

These test your library from the outside, like a real user would. Each file in `tests/` is a separate crate.

```
my_project/
  src/
    lib.rs
  tests/
    integration_test.rs
    search_tests.rs
```

```rust
// tests/integration_test.rs
use my_project::public_function;

#[test]
fn test_from_outside() {
    assert_eq!(public_function(5), 11);
}
```

No `#[cfg(test)]` needed. The entire `tests/` directory is test-only by convention.

### Shared Test Helpers

If multiple integration test files need shared setup code, put it in `tests/common/mod.rs`.

```
tests/
  common/
    mod.rs
  integration_test.rs
  search_tests.rs
```

```rust
// tests/common/mod.rs
pub fn setup_test_data() -> Vec<String> {
    vec!["line one".to_string(), "line two".to_string()]
}

// tests/integration_test.rs
mod common;

#[test]
fn test_with_shared_setup() {
    let data = common::setup_test_data();
    assert_eq!(data.len(), 2);
}
```

The `common/mod.rs` pattern is important. If you just create `tests/common.rs`, Cargo treats it as its own test file and tries to run it.

---

## Documentation Tests

This is one of Rust's best features. Code examples in doc comments get compiled and tested automatically.

**Analogy:** Imagine if every code example in a textbook was automatically checked every time the textbook was printed. Stale examples would be caught instantly. That is doc tests.

```rust
/// Adds two numbers together.
///
/// # Examples
///
/// ```
/// let result = my_crate::add(2, 3);
/// assert_eq!(result, 5);
/// ```
pub fn add(a: i32, b: i32) -> i32 {
    a + b
}
```

Run `cargo test` and this example is compiled and executed. If the code does not compile or the assert fails, the test fails. Your documentation can never go stale.

You can hide setup lines with `#`:

```rust
/// ```
/// # fn main() {
/// let x = 42;
/// assert_eq!(x, 42);
/// # }
/// ```
```

Lines starting with `#` run but do not appear in the generated docs.

---

## Useful Test Attributes

### #[ignore] for Slow Tests

```rust
#[test]
#[ignore]
fn expensive_test() {
    // This takes 30 seconds to run
    // Skipped by default
}
```

```bash
# Run only ignored tests
cargo test -- --ignored

# Run ALL tests including ignored
cargo test -- --include-ignored
```

Good for tests that hit a database, make network calls, or run heavy computations.

---

## Making Code Testable

Rust does not have built-in mocking. Instead, you design for testability using traits and generics.

**Analogy:** Instead of testing with a real jet engine, you build a test stand that accepts any engine-shaped object. Then you plug in a simple test engine that behaves predictably.

```rust
trait DataStore {
    fn get(&self, key: &str) -> Option<String>;
}

struct RealDatabase;
impl DataStore for RealDatabase {
    fn get(&self, key: &str) -> Option<String> {
        // Real database query
        todo!()
    }
}

struct MockDatabase {
    data: std::collections::HashMap<String, String>,
}
impl DataStore for MockDatabase {
    fn get(&self, key: &str) -> Option<String> {
        self.data.get(key).cloned()
    }
}

fn lookup_user(store: &dyn DataStore, username: &str) -> String {
    store.get(username).unwrap_or_else(|| "unknown".to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashMap;

    #[test]
    fn test_lookup_existing_user() {
        let mut data = HashMap::new();
        data.insert("alice".to_string(), "Alice Smith".to_string());
        let mock = MockDatabase { data };

        assert_eq!(lookup_user(&mock, "alice"), "Alice Smith");
    }

    #[test]
    fn test_lookup_missing_user() {
        let mock = MockDatabase { data: HashMap::new() };
        assert_eq!(lookup_user(&mock, "bob"), "unknown");
    }
}
```

For more complex mocking, the `mockall` crate generates mock implementations from traits automatically.

---

## Common Mistakes

**Forgetting #[cfg(test)]:** Without it, your test module compiles into your release binary. Wasted space. Possibly leaking test helpers.

**Not using the `expected` parameter in #[should_panic]:** A bare `#[should_panic]` passes if anything panics. A bug in unrelated code could make the test pass for the wrong reason. Always specify the expected message.

**Ignoring doc tests:** They look like comments but they are real tests. If you write example code in docs, make sure it actually compiles.

**Testing only the happy path:** Test edge cases. Empty input. Zero values. Very large values. The bug is always in the case you did not test.

---

## Exercises

1. Write a `Rectangle` struct with `width` and `height` fields. Add an `area()` method and a `can_hold(&self, other: &Rectangle) -> bool` method. Write unit tests for both, including edge cases like zero-width rectangles.

2. Write a function `parse_age(input: &str) -> Result<u32, String>` that parses a string into a valid age (0-150). Write tests for valid ages, non-numeric input, negative numbers, and out-of-range values.

3. Create a small library with a public function and write integration tests for it in the `tests/` directory. Include a `tests/common/mod.rs` with a shared helper.

4. Write a function with a doc comment that includes a runnable example. Verify it passes `cargo test`.

5. Refactor a function to accept a trait instead of a concrete type, then write tests using a mock implementation of that trait.
