# Lesson 07: Error Handling

## What you'll learn
- Rust has no exceptions. Errors are values you must deal with.
- panic! for unrecoverable errors
- Result<T, E> for recoverable errors
- The ? operator (this will change your life)
- Custom error types
- When to panic vs when to return Result

---

## Philosophy: Errors Are Values, Not Surprises

**Coming from Python:** In Python, errors are exceptions. They fly up the call stack invisibly until something catches them. Forget a `try/except`? Runtime crash. In Rust, errors are just values -- specifically, they are enum variants. The compiler forces you to acknowledge them. This feels annoying at first. Then you realize you never again get a production crash from an unhandled exception.

### Why No Exceptions?

Most languages use exceptions (Python's try/except, Java's try/catch). The problem is exceptions are invisible in the type system. Looking at a Python function signature, you have no idea what it might throw. Rust took inspiration from functional languages (Haskell, OCaml) that treat errors as values. This means the type signature tells you exactly what can go wrong: `fn read_file(path: &str) -> Result<String, io::Error>`. You can see the error type right there. The compiler forces you to handle it. No more "I forgot to catch that exception" deployed to production at 3am.

Rust splits errors into two categories:

1. **Unrecoverable** -- something so wrong that continuing is dangerous. Use `panic!`.
2. **Recoverable** -- something went wrong but you can handle it. Use `Result<T, E>`.

---

## panic! - Pull the Fire Alarm

**Analogy:** `panic!` is pulling the fire alarm in a building. Everything stops. Everyone evacuates. You use it when continuing would be dangerous or nonsensical. You do NOT pull the fire alarm because the coffee machine is broken.

```rust
fn main() {
    panic!("something went terribly wrong");
}
```

Output:
```
thread 'main' panicked at src/main.rs:2:5:
something went terribly wrong
```

### When Does Rust panic Implicitly?

```rust
fn main() {
    let v = vec![1, 2, 3];
    println!("{}", v[99]); // panic! index out of bounds
}
```

Accessing an out-of-bounds index panics. In Python you get `IndexError`. In Rust the program crashes immediately. No way to catch it in normal code flow (there is `catch_unwind` but it is not meant for regular error handling).

### When to Use panic!

- Your program is in an impossible state
- A bug was found (invariant violated)
- During prototyping when you have not decided how to handle errors yet
- In tests (failed assertions panic)

For everything else, use `Result`.

---

## Result<T, E> - The Bread and Butter

**Analogy:** `Result` is like getting mail. You open the mailbox and find either your package (`Ok(value)`) or a "delivery failed" notice (`Err(error)`). You HAVE to check which one it is. The mailbox does not let you blindly reach in and assume your package is there.

`Result` is an enum built into Rust:

```rust
enum Result<T, E> {
    Ok(T),    // success, contains the value
    Err(E),   // failure, contains the error
}
```

### Basic Usage

```rust
use std::fs;

fn main() {
    let result = fs::read_to_string("hello.txt");

    match result {
        Ok(contents) => println!("File contents: {}", contents),
        Err(error) => println!("Failed to read file: {}", error),
    }
}
```

**Coming from Python:** This is like wrapping everything in `try/except`, but the compiler makes it mandatory. You literally cannot use the value inside a `Result` without first checking if it is `Ok` or `Err`.

### Returning Result from Your Own Functions

```rust
fn parse_age(input: &str) -> Result<u32, String> {
    match input.trim().parse::<u32>() {
        Ok(age) if age <= 150 => Ok(age),
        Ok(age) => Err(format!("{} is not a realistic age", age)),
        Err(_) => Err(format!("'{}' is not a valid number", input)),
    }
}

fn main() {
    match parse_age("25") {
        Ok(age) => println!("Age: {}", age),
        Err(e) => println!("Error: {}", e),
    }

    match parse_age("abc") {
        Ok(age) => println!("Age: {}", age),
        Err(e) => println!("Error: {}", e),
    }
}
```

---

## unwrap() and expect() - Living Dangerously

If you are sure a Result is Ok, you can call `unwrap()` to get the value directly. If it is actually an Err, your program panics.

```rust
fn main() {
    let contents = fs::read_to_string("hello.txt").unwrap();
    // If file doesn't exist: panic!

    let contents = fs::read_to_string("hello.txt")
        .expect("Failed to read hello.txt");
    // Same thing but with a better error message on panic
}
```

`expect` is like `unwrap` but lets you provide context. When it panics, you see your message instead of a generic one.

### When to Use Them

- **Prototyping:** You are figuring out logic and do not want to handle errors yet.
- **Tests:** If it fails, you want the test to crash.
- **Truly impossible errors:** You KNOW it cannot fail. (But be humble. You probably do not know.)

### When NOT to Use Them

- **Production code:** Your program will crash at runtime.
- **Library code:** You are forcing the caller to crash. Let them decide how to handle the error.
- **Anywhere user input is involved:** Users will always find a way to break it.

---

## The ? Operator: The Game Changer

Matching on every Result is verbose. Look at this:

```rust
use std::fs;
use std::io;

fn read_username() -> Result<String, io::Error> {
    let contents = match fs::read_to_string("username.txt") {
        Ok(c) => c,
        Err(e) => return Err(e),
    };
    Ok(contents.trim().to_string())
}
```

All that match code just to say "if it failed, pass the error up." The `?` operator does exactly that in one character:

```rust
fn read_username() -> Result<String, io::Error> {
    let contents = fs::read_to_string("username.txt")?;
    Ok(contents.trim().to_string())
}
```

The `?` after a Result expression means: if it is `Ok`, unwrap the value and continue. If it is `Err`, return the error immediately from this function.

That is it. One character replaces five lines.

### Chaining with ?

You can chain multiple fallible operations cleanly.

```rust
use std::fs;
use std::io;

fn read_first_line(path: &str) -> Result<String, io::Error> {
    let contents = fs::read_to_string(path)?;
    let first_line = contents
        .lines()
        .next()
        .ok_or(io::Error::new(io::ErrorKind::InvalidData, "file is empty"))?;
    Ok(first_line.to_string())
}
```

Each `?` is a potential early return. The happy path reads top to bottom with no nesting. The error path is handled automatically.

**Coming from Python:** This is like if every function call had an invisible `try/except` that re-raised the exception. Except it is explicit, type-checked, and zero-cost at runtime.

### ? Works with Option Too

The `?` operator also works with `Option`. If the value is `None`, it returns `None` from the function immediately.

```rust
fn first_even(numbers: &[i32]) -> Option<i32> {
    let first = numbers.first()?;  // returns None if slice is empty
    if first % 2 == 0 {
        Some(*first)
    } else {
        None
    }
}

fn main() {
    println!("{:?}", first_even(&[2, 3, 4]));  // Some(2)
    println!("{:?}", first_even(&[]));          // None
    println!("{:?}", first_even(&[3, 4, 5]));   // None
}
```

### Important Rule

The `?` operator can only be used in functions that return `Result` (or `Option`). You cannot use `?` in `main()` unless you change its signature:

```rust
use std::fs;
use std::io;

fn main() -> Result<(), io::Error> {
    let contents = fs::read_to_string("hello.txt")?;
    println!("{}", contents);
    Ok(())
}
```

---

## Propagating Errors Through Function Chains

The real power of `?` shows when you have multiple layers.

```rust
use std::fs;
use std::io;
use std::num::ParseIntError;

#[derive(Debug)]
enum AppError {
    Io(io::Error),
    Parse(ParseIntError),
}

impl From<io::Error> for AppError {
    fn from(e: io::Error) -> AppError {
        AppError::Io(e)
    }
}

impl From<ParseIntError> for AppError {
    fn from(e: ParseIntError) -> AppError {
        AppError::Parse(e)
    }
}

fn read_number_from_file(path: &str) -> Result<i32, AppError> {
    let contents = fs::read_to_string(path)?;  // io::Error -> AppError
    let number = contents.trim().parse::<i32>()?;  // ParseIntError -> AppError
    Ok(number)
}

fn double_number_from_file(path: &str) -> Result<i32, AppError> {
    let n = read_number_from_file(path)?;
    Ok(n * 2)
}
```

The `?` operator automatically calls `From::from()` on the error to convert it. That is how different error types flow through the same `Result`. More on that below.

---

## Custom Error Types

For small programs, `String` as the error type works fine. For real projects, define your own error enum. You add `From` impls so `?` can convert automatically, and a `Display` impl so the error prints nicely. The propagation example above shows this pattern. It is repetitive boilerplate, which is why the ecosystem has crates for it.

---

## The From Trait: How ? Works Under the Hood

When you write `some_result?`, Rust does roughly this:

```rust
match some_result {
    Ok(val) => val,
    Err(e) => return Err(From::from(e)),
}
```

The `From::from(e)` call converts the error from whatever type it is into whatever error type your function returns. So if your function returns `Result<T, AppError>` and the inner call returns `Result<T, io::Error>`, Rust calls `AppError::from(io_error)`.

You saw this in the propagation example above. Implement `From<SourceError> for YourError` and `?` just works.

---

## Real-World Crates: anyhow and thiserror

Writing all those `From` implementations and `Display` implementations gets tedious. Two crates handle this.

### thiserror - For Libraries

Generates the boilerplate for you with derive macros.

```rust
use thiserror::Error;

#[derive(Debug, Error)]
enum DataError {
    #[error("failed to read file: {0}")]
    IoError(#[from] std::io::Error),

    #[error("failed to parse data: {0}")]
    ParseError(#[from] std::num::ParseIntError),

    #[error("validation failed: {0}")]
    ValidationError(String),
}
```

That is it. `#[from]` generates the `From` impl. `#[error("...")]` generates the `Display` impl. Clean.

### anyhow - For Applications

When you do not need specific error types and just want things to work.

```rust
use anyhow::{Context, Result};

fn read_config(path: &str) -> Result<String> {
    let contents = std::fs::read_to_string(path)
        .context(format!("failed to read config from {}", path))?;
    Ok(contents)
}
```

`anyhow::Result<T>` is `Result<T, anyhow::Error>` where `anyhow::Error` can hold any error type. The `.context()` method wraps the error with extra information.

**Rule of thumb:** Use `thiserror` in libraries (callers need specific error types). Use `anyhow` in applications (you just want good error messages).

---

## When to panic! vs When to Return Result

| Situation | Use |
|-----------|-----|
| Bug in your code (impossible state) | panic! |
| Index out of bounds on trusted data | panic! |
| User gave bad input | Result |
| File might not exist | Result |
| Network request might fail | Result |
| Parsing external data | Result |
| Tests and examples | unwrap / expect |
| Prototype code | unwrap / expect |

**The general rule:** If the caller could reasonably want to handle the failure, return Result. If the failure means your code has a bug, panic.

---

## Common Mistakes

### Mistake 1: unwrap Everywhere

```rust
// Bad: production code that crashes on any error
fn load_config() -> Config {
    let text = fs::read_to_string("config.toml").unwrap();
    let config: Config = parse_config(&text).unwrap();
    config
}
```

Replace with `?` and return Result:

```rust
fn load_config() -> Result<Config, AppError> {
    let text = fs::read_to_string("config.toml")?;
    let config = parse_config(&text)?;
    Ok(config)
}
```

### Mistake 2: Not Propagating Errors

```rust
// Bad: silently ignoring errors
fn save_data(data: &str) {
    let _ = fs::write("output.txt", data);  // error thrown away
}

// Good: return the error so the caller can decide
fn save_data(data: &str) -> Result<(), io::Error> {
    fs::write("output.txt", data)?;
    Ok(())
}
```

### Mistake 3: Using ? in a Function that Returns ()

The `?` operator only works in functions that return `Result` or `Option`. If `main` returns `()`, add `-> Result<(), Error>` and an `Ok(())` at the end.

---

## Exercises

**Exercise 1:** Write a function `safe_divide(a: f64, b: f64) -> Result<f64, String>` that returns an error if `b` is zero. Call it from main using match, then rewrite the call using `unwrap`, then using `expect`, then using `?` (you will need to change main's return type for the `?` version).

**Exercise 2:** Write a function `parse_pair(s: &str) -> Result<(i32, i32), String>` that takes a string like `"10,20"` and returns the two numbers. Handle: missing comma, non-numeric values, wrong number of parts. Use the `?` operator with `map_err` to convert errors.

**Exercise 3:** Create a custom error enum `FileProcessError` with variants for IO errors, parse errors, and empty input. Implement `From<io::Error>` and `From<ParseIntError>`. Write a function that reads a file of numbers (one per line), parses them, and returns the sum. Use `?` throughout.

**Exercise 4:** Take this unwrap-heavy code and rewrite it to use proper error handling with `?`:

```rust
fn process() {
    let content = std::fs::read_to_string("data.txt").unwrap();
    let first_line = content.lines().next().unwrap();
    let number: i32 = first_line.parse().unwrap();
    let result = 100 / number;  // what if number is 0?
    println!("Result: {}", result);
}
```

**Exercise 5:** Using the `thiserror` or `anyhow` crate (add it to Cargo.toml), rewrite Exercise 3 using derive macros to eliminate the manual `From` and `Display` implementations. Compare the amount of code.
