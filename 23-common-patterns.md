# Lesson 23: Common Patterns

**What you'll learn:**

- The Builder pattern for constructing complex objects
- The Newtype pattern for type safety
- The Type State pattern for compile-time guarantees
- From/Into conversions and Deref coercion
- RAII, Cow, and Display/Debug patterns
- Idiomatic error handling patterns

---

Every language has idioms. These are Rust's most important patterns. Learn them and Rust code reads like prose instead of hieroglyphics. **Coming from Python:** Python has list comprehensions, context managers, dunder methods. Rust's patterns serve the same purpose: making common tasks clean and predictable.

---

## The Builder Pattern

**Analogy:** Like ordering a custom sandwich. You start with bread, add cheese, add lettuce, then call `.build()` to get your sandwich. Each step returns the builder so you can chain. You never get a half-built sandwich by accident.

**Why this exists:** Rust has no default arguments. No keyword arguments. No function overloading. When you need to construct an object with many optional fields, builders are the answer.

```rust
struct Server {
    host: String,
    port: u16,
    max_connections: u32,
    timeout_secs: u64,
}

struct ServerBuilder {
    host: String,
    port: u16,
    max_connections: u32,
    timeout_secs: u64,
}

impl ServerBuilder {
    fn new(host: &str, port: u16) -> Self {
        ServerBuilder {
            host: host.to_string(),
            port,
            max_connections: 100,  // sensible default
            timeout_secs: 30,      // sensible default
        }
    }

    fn max_connections(mut self, n: u32) -> Self {
        self.max_connections = n;
        self
    }

    fn timeout(mut self, secs: u64) -> Self {
        self.timeout_secs = secs;
        self
    }

    fn build(self) -> Server {
        Server {
            host: self.host,
            port: self.port,
            max_connections: self.max_connections,
            timeout_secs: self.timeout_secs,
        }
    }
}

fn main() {
    let server = ServerBuilder::new("localhost", 8080)
        .max_connections(500)
        .timeout(60)
        .build();

    println!("Server on {}:{}", server.host, server.port);
}
```

Each method takes `mut self` (ownership), modifies it, and returns `self`. That enables chaining. The `build()` method consumes the builder and produces the final object.

---

## The Newtype Pattern

**Analogy:** Like putting a label on a bottle. The water inside is the same, but the label prevents you from confusing "drinking water" with "cleaning water." Same underlying type, different meaning.

Wrap a type in a single-field tuple struct to create a distinct type.

```rust
struct Meters(f64);
struct Kilometers(f64);

fn travel_distance(distance: Kilometers) {
    println!("Traveling {} km", distance.0);
}

fn main() {
    let d = Kilometers(5.0);
    travel_distance(d);

    // This will not compile:
    // let m = Meters(5000.0);
    // travel_distance(m);  // ERROR: expected Kilometers, found Meters
}
```

The compiler stops you from mixing up Meters and Kilometers. The Mars Climate Orbiter crashed because of a unit mixup. Newtypes prevent that at compile time.

### Newtype for the Orphan Rule

Rust's orphan rule says you cannot implement an external trait on an external type. Newtypes work around that.

```rust
use std::fmt;

struct Wrapper(Vec<String>);

impl fmt::Display for Wrapper {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "[{}]", self.0.join(", "))
    }
}

fn main() {
    let w = Wrapper(vec!["hello".to_string(), "world".to_string()]);
    println!("{}", w);  // [hello, world]
}
```

You cannot implement `Display` for `Vec<String>` directly. But `Wrapper` is your type so you can implement whatever you want on it.

---

## The Type State Pattern

**Analogy:** Think of a traffic light. It can be Red, Yellow, or Green. You cannot go from Red directly to Green -- it must pass through a specific sequence. The type state pattern makes the compiler enforce these sequences.

Use the type system to make illegal states unrepresentable.

```rust
struct Locked;
struct Unlocked;

struct Door<State> {
    _state: std::marker::PhantomData<State>,
    name: String,
}

impl Door<Locked> {
    fn new(name: &str) -> Self {
        Door {
            _state: std::marker::PhantomData,
            name: name.to_string(),
        }
    }

    fn unlock(self) -> Door<Unlocked> {
        println!("Unlocking {}", self.name);
        Door {
            _state: std::marker::PhantomData,
            name: self.name,
        }
    }
}

impl Door<Unlocked> {
    fn open(&self) {
        println!("Opening {}", self.name);
    }

    fn lock(self) -> Door<Locked> {
        println!("Locking {}", self.name);
        Door {
            _state: std::marker::PhantomData,
            name: self.name,
        }
    }
}

fn main() {
    let door = Door::<Locked>::new("Front Door");
    // door.open();  // ERROR: no method `open` on Door<Locked>

    let door = door.unlock();
    door.open();  // Works

    let door = door.lock();
    // door.open();  // ERROR again: it is locked
}
```

You literally cannot call `.open()` on a locked door. The compiler rejects it. No runtime checks. No boolean flags. The type system enforces the state machine.

---

## From/Into Conversions

The idiomatic way to convert between types. Implement `From<X> for Y` and you get `Into<Y> for X` for free.

```rust
struct Celsius(f64);
struct Fahrenheit(f64);

impl From<Celsius> for Fahrenheit {
    fn from(c: Celsius) -> Self {
        Fahrenheit(c.0 * 9.0 / 5.0 + 32.0)
    }
}

fn main() {
    let boiling = Celsius(100.0);
    let f: Fahrenheit = boiling.into();     // Into (free from From)
    println!("{}F", f.0);                   // 212F

    let f = Fahrenheit::from(Celsius(0.0)); // From directly
    println!("{}F", f.0);                   // 32F
}
```

### Using Into in Function Signatures

This makes functions accept multiple types cleanly.

```rust
fn greet(name: impl Into<String>) {
    let name = name.into();
    println!("Hello, {}!", name);
}

fn main() {
    greet("world");                // &str -> String
    greet(String::from("Rust"));   // String -> String (no-op)
}
```

The caller does not need to think about conversions.

---

## Deref Coercion

Rust automatically converts `&String` to `&str`, `&Vec<T>` to `&[T]`, and `&Box<T>` to `&T`. This is Deref coercion.

```rust
fn print_length(s: &str) {
    println!("Length: {}", s.len());
}

fn main() {
    let owned = String::from("hello");
    print_length(&owned);  // &String automatically becomes &str
}
```

**Coming from Python:** There is no direct equivalent in Python. Deref coercion is how Rust avoids forcing you to write `&*s` everywhere -- it automatically unwraps pointer types so `&String` becomes `&str` without explicit conversion.

Write functions that take `&str` instead of `&String`, and `&[T]` instead of `&Vec<T>`. Your functions become more flexible.

---

## The RAII Pattern

**Analogy:** Like a hotel room. You get resources at check-in, everything is cleaned up at check-out, automatically. You do not call housekeeping yourself. The system handles it when your stay ends.

RAII stands for Resource Acquisition Is Initialization. Resources like files, locks, and connections are tied to object lifetimes. The `Drop` trait handles cleanup.

```rust
struct TempFile { path: String }

impl TempFile {
    fn new(path: &str) -> Self {
        println!("Creating temp file: {}", path);
        TempFile { path: path.to_string() }
    }
}

impl Drop for TempFile {
    fn drop(&mut self) {
        println!("Deleting temp file: {}", self.path);
    }
}

fn main() {
    {
        let _tmp = TempFile::new("/tmp/data.txt");
        println!("Using temp file...");
    }  // _tmp is dropped here, file is deleted
    println!("Temp file is gone");
}
```

**Coming from Python:** This is like context managers (`with open(...) as f:`). But in Rust every value has RAII behavior. No `with` blocks needed. Cleanup happens when the value goes out of scope.

---

## Cow: Clone on Write

**Analogy:** Like reading a shared newspaper in a cafe. You just read it. But the moment you want to write on it, you make a photocopy first. You only pay the copying cost when you actually need to modify.

`Cow<T>` delays cloning until mutation is needed. It can hold either a borrowed reference or an owned value.

```rust
use std::borrow::Cow;

fn maybe_uppercase(s: &str, shout: bool) -> Cow<'_, str> {
    if shout {
        Cow::Owned(s.to_uppercase())  // Allocates a new String
    } else {
        Cow::Borrowed(s)  // Zero cost, just borrows
    }
}

fn main() {
    let quiet = maybe_uppercase("hello", false);
    let loud = maybe_uppercase("hello", true);
    println!("{}, {}", quiet, loud);  // hello, HELLO
}
```

Use `Cow` when a function sometimes needs to allocate and sometimes does not. It avoids unnecessary cloning in the common case.

---

## Display and Debug Traits

Two ways to format your types as strings.

- `Debug` is for developers. Derived automatically with `#[derive(Debug)]`. Use `{:?}`.
- `Display` is for users. Must be implemented manually. Use `{}`.

```rust
use std::fmt;

#[derive(Debug)]
struct Point {
    x: f64,
    y: f64,
}

impl fmt::Display for Point {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "({}, {})", self.x, self.y)
    }
}

fn main() {
    let p = Point { x: 3.0, y: 4.0 };
    println!("Debug:   {:?}", p);   // Point { x: 3.0, y: 4.0 }
    println!("Display: {}", p);     // (3, 4)
}
```

Implement `Display` for user-facing output. Derive `Debug` on almost everything -- it costs nothing and helps during development.

---

## Error Handling Patterns

Combine everything above: an error enum with `Display`, `From` conversions, and the `?` operator. You saw error handling in Lesson 09. Here is the idiomatic pattern using the traits from this lesson.

```rust
use std::{fmt, io, num::ParseIntError};

#[derive(Debug)]
enum AppError {
    Io(io::Error),
    Parse(ParseIntError),
}

impl fmt::Display for AppError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            AppError::Io(e) => write!(f, "IO error: {}", e),
            AppError::Parse(e) => write!(f, "Parse error: {}", e),
        }
    }
}

impl From<io::Error> for AppError {
    fn from(e: io::Error) -> Self { AppError::Io(e) }
}

impl From<ParseIntError> for AppError {
    fn from(e: ParseIntError) -> Self { AppError::Parse(e) }
}

impl std::error::Error for AppError {}

fn read_and_parse(path: &str) -> Result<i32, AppError> {
    let content = std::fs::read_to_string(path)?;  // auto-converts via From
    let number: i32 = content.trim().parse()?;      // auto-converts via From
    Ok(number)
}
```

The `?` operator calls `From` automatically. For less boilerplate, use the `thiserror` crate. For applications (not libraries), `anyhow` lets you skip custom error types entirely.

---

## Common Mistakes

**Overengineering with patterns.** Not every struct needs a builder. Not every type needs a newtype. Use patterns when they solve a real problem.

**Reinventing From/Into.** If you write `.to_something()` to convert types, check if `From`/`Into` fits better. Standard traits mean standard expectations.

**Skipping Display on public types.** If users print your type, implement `Display`. Showing `MyType { field: 42 }` in user output is not professional.

**Ignoring Deref conventions.** Accept `&str` not `&String`. Accept `&[T]` not `&Vec<T>`. This makes your API flexible and idiomatic.

---

## Exercises

1. Build a `RequestBuilder` for an HTTP-like request struct with method, URL, headers, and body. Use method chaining and `.build()`.

2. Create `UserId(u64)` and `OrderId(u64)` newtypes. Write a function that takes `UserId` and verify that passing `OrderId` causes a compile error.

3. Implement `From<Vec<String>>` for a custom `Paragraph` struct. Write a function that accepts `impl Into<Paragraph>`.

4. Create a `Connection` struct that implements `Drop` to print "Connection closed." Verify with a scope test.

5. Write an error enum wrapping `io::Error` and a custom validation error. Implement `Display`, `From`, and use `?` in a function that reads and validates a file.
