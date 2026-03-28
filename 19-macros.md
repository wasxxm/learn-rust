# Lesson 19: Macros

**What you'll learn:**
- What macros are and how they differ from functions
- Writing declarative macros with macro_rules!
- Pattern matching on code with macro syntax
- The three types of procedural macros
- When to use macros vs functions vs generics
- Reading macro error messages

---

## What Are Macros?

Macros write code that writes code. When you call `println!("hello {}", name)`, the compiler does not see a function call. The `println!` macro expands at compile time into a bunch of formatting code tailored to your specific format string. By the time the compiler checks types and generates machine code, the macro is gone. Only its output remains.

**Think of it this way.** A macro is like a smart rubber stamp. You describe the pattern once and then stamp out customized code every time you use it. `println!` doesn't receive a format string at runtime and parse it. The macro sees your format string at compile time and generates exactly the code needed for those specific arguments. Wrong number of arguments? The macro catches it before your code ever runs.

**Coming from Python:** Python has no real equivalent. Decorators are the closest thing, but they transform code at runtime. Rust macros work at compile time. They see the source code as tokens and produce new source code. By the time your program runs, every macro has already been expanded and type-checked.

## Macros vs Functions

| Feature | Function | Macro |
|---|---|---|
| Arguments | Fixed number and types | Variable number, any syntax |
| When it runs | Runtime | Compile time |
| Type checking | On function itself | On expanded code |
| Can generate code | No | Yes |
| Syntax | `foo()` | `foo!()` |

A function takes values and returns values. A macro takes code and returns code.

### Why Rust Has Macros

C has preprocessor macros (#define) that do simple text substitution. They are powerful but dangerous -- no type checking, no hygiene, endless bugs from unexpected expansion. Most modern languages dropped macros entirely and lost the ability to do compile-time code generation.

Rust brought macros back with safety. Declarative macros (macro_rules!) pattern-match on syntax tokens, not raw text. They are hygienic -- variables inside a macro do not leak into your code. Procedural macros can inspect and transform entire struct definitions. This enables patterns that are impossible with plain functions: `vec![]` accepting any number of arguments, `#[derive(Debug)]` auto-generating trait implementations, and `println!` doing compile-time format string checking. The key insight is that Rust macros run at compile time and produce type-checked code, giving you metaprogramming power without the footguns of C macros.

## Declarative Macros with macro_rules!

These are the most common macros. They use pattern matching on Rust syntax. If you understood `match` expressions, this is the same idea but matching on code tokens instead of values.

**Think of it like a mail merge.** You write a template with blanks, then the macro fills in the blanks with whatever code you give it.

### Your First Macro

```rust
macro_rules! say_hello {
    () => {
        println!("Hello!");
    };
}

fn main() {
    say_hello!();  // Expands to: println!("Hello!");
}
```

The `()` on the left of `=>` is the pattern (what you write when calling the macro). The block on the right is what it expands into.

### Macros with Parameters

```rust
macro_rules! greet {
    ($name:expr) => {
        println!("Hello, {}!", $name);
    };
}

fn main() {
    greet!("Alice");   // println!("Hello, {}!", "Alice");
    greet!(42);        // println!("Hello, {}!", 42);
    let x = "Bob";
    greet!(x);         // println!("Hello, {}!", x);
}
```

`$name:expr` means "capture any Rust expression and call it `$name`." The `:expr` part is a fragment specifier that tells the macro what kind of syntax to expect.

### Fragment Specifiers

| Specifier | Matches | Example |
|---|---|---|
| `$x:expr` | Any expression | `42`, `a + b`, `foo()` |
| `$x:ident` | An identifier | `my_var`, `String`, `foo` |
| `$x:ty` | A type | `i32`, `String`, `Vec<u8>` |
| `$x:stmt` | A statement | `let x = 5` |
| `$x:pat` | A pattern | `Some(x)`, `_`, `1..=5` |
| `$x:literal` | A literal value | `42`, `"hello"`, `true` |
| `$x:tt` | A single token tree | Anything: `+`, `foo`, `{ ... }` |
| `$x:block` | A block | `{ statements }` |

### Multiple Patterns

Macros can match different patterns, like match arms.

```rust
macro_rules! calculate {
    (add $a:expr, $b:expr) => { $a + $b };
    (mul $a:expr, $b:expr) => { $a * $b };
}

fn main() {
    let sum = calculate!(add 2, 3);   // 5
    let product = calculate!(mul 4, 5); // 20
    println!("{}, {}", sum, product);
}
```

### Repetition: The Real Power

The `$(...)` syntax with `*` or `+` lets macros accept a variable number of arguments. This is something functions simply cannot do.

```rust
macro_rules! make_vec {
    ( $( $element:expr ),* ) => {
        {
            let mut v = Vec::new();
            $( v.push($element); )*
            v
        }
    };
}

fn main() {
    let v = make_vec![1, 2, 3, 4, 5];
    println!("{:?}", v);  // [1, 2, 3, 4, 5]
}
```

Breaking this down:
- `$( $element:expr ),*` -- match zero or more expressions separated by commas
- `$( v.push($element); )*` -- repeat the push statement for each matched expression

This is essentially how `vec!` works in the standard library.

### A More Practical Example: HashMap Literal

```rust
macro_rules! hash_map {
    ( $( $key:expr => $value:expr ),* $(,)? ) => {
        {
            let mut map = std::collections::HashMap::new();
            $( map.insert($key, $value); )*
            map
        }
    };
}

fn main() {
    let scores = hash_map! {
        "Alice" => 100,
        "Bob" => 85,
        "Charlie" => 92,
    };
    println!("{:?}", scores);
}
```

The `$(,)?` at the end allows an optional trailing comma.

### Creating Functions with Macros

Macros can generate entire functions. This is useful when you have repetitive function definitions.

```rust
macro_rules! make_adder {
    ($name:ident, $amount:expr) => {
        fn $name(x: i32) -> i32 {
            x + $amount
        }
    };
}

make_adder!(add_one, 1);
make_adder!(add_ten, 10);
make_adder!(add_hundred, 100);

fn main() {
    println!("{}", add_one(5));      // 6
    println!("{}", add_ten(5));      // 15
    println!("{}", add_hundred(5));  // 105
}
```

## Procedural Macros (Overview)

Procedural macros are more powerful than declarative macros. They receive Rust code as input, manipulate it as a data structure (a token stream), and output new Rust code. They live in their own crate with a special crate type.

There are three kinds.

### 1. Derive Macros

You've already used these. `#[derive(Debug)]` generates an implementation of the `Debug` trait for your struct. `#[derive(Clone)]`, `#[derive(Serialize)]` -- same idea.

```rust
#[derive(Debug, Clone, PartialEq)]
struct Point {
    x: f64,
    y: f64,
}

fn main() {
    let p = Point { x: 1.0, y: 2.0 };
    println!("{:?}", p);           // Debug: Point { x: 1.0, y: 2.0 }
    let p2 = p.clone();           // Clone
    assert_eq!(p, p2);            // PartialEq
}
```

The derive macro reads your struct definition and generates the trait implementation code. You would otherwise have to write it by hand.

### 2. Attribute Macros

These modify the item they're attached to. You've seen `#[tokio::main]` which transforms an `async fn main()` into a regular `fn main()` that sets up a runtime.

```rust
#[tokio::main]
async fn main() {
    println!("hello");
}

// The macro transforms this into roughly:
// fn main() {
//     tokio::runtime::Runtime::new().unwrap().block_on(async {
//         println!("hello");
//     });
// }
```

`#[test]` is another attribute macro. It marks a function as a test case for `cargo test`.

### 3. Function-Like Procedural Macros

These look like function calls but are macros. Libraries like `sqlx` use them for compile-time checked SQL.

```rust
// sqlx example (conceptual)
let users = sqlx::query!("SELECT * FROM users WHERE age > $1", 18)
    .fetch_all(&pool)
    .await?;
// The query! macro checks your SQL syntax at compile time against your database
```

## Standard Macros You Already Know

You've been using macros since lesson 1.

```rust
fn main() {
    // Output
    println!("formatted: {}", 42);
    eprintln!("error message");

    // Collections
    let v = vec![1, 2, 3];

    // String formatting
    let s = format!("hello {}", "world");

    // Assertions (used in tests)
    assert!(true);
    assert_eq!(2 + 2, 4);
    assert_ne!(2 + 2, 5);

    // Placeholders
    // todo!("implement later")       -- compiles but panics at runtime
    // unimplemented!()               -- same, for intentionally missing code

    // Conditional compilation
    if cfg!(target_os = "linux") {
        println!("running on linux");
    }

    // Include file contents as a string at compile time
    // let sql = include_str!("query.sql");

    // Include file contents as bytes at compile time
    // let image = include_bytes!("logo.png");
}
```

## Macro Hygiene

Rust macros are "hygienic." Variables created inside a macro don't leak into the calling code and vice versa. This prevents a class of bugs common in C preprocessor macros.

```rust
macro_rules! make_x {
    () => {
        let x = 42;  // This x is scoped to the macro expansion
    };
}

fn main() {
    let x = 10;
    make_x!();
    println!("{}", x);  // Still 10, not 42. Macro's x is separate.
}
```

In C, `#define MAKE_X int x = 42;` would overwrite your local `x`. Rust prevents this.

## When to Use Macros vs Functions vs Generics

Prefer functions. They're simpler, give better error messages, and are easier to debug.

Prefer generics when you need to work with multiple types. `fn largest<T: Ord>(list: &[T]) -> &T` is cleaner than a macro.

Use macros when you genuinely need:
- Variable number of arguments (`println!` takes any number)
- Code generation (deriving trait implementations)
- Domain-specific syntax (`html!`, `sql!`)
- Compile-time computation (`include_str!`, `env!`)

If you can do it with a function, do it with a function.

## Reading Macro Error Messages

Macro errors can be confusing because the compiler reports errors in the expanded code, not your macro call.

```rust
macro_rules! add_one {
    ($x:expr) => { $x + 1 };
}

fn main() {
    let result = add_one!("hello");
    // Error: cannot add `{integer}` to `&str`
    // The error points at the macro expansion, not your call.
    // You have to trace back to understand that "hello" can't be added to 1.
}
```

Tips for debugging macros:
- Use `cargo expand` (install with `cargo install cargo-expand`) to see what a macro expands to
- Start simple and add complexity incrementally
- Test each macro pattern separately

---

## Common Mistakes

**1. Overly complex macros**

If your macro is more than 20-30 lines, consider whether a function, trait, or code generation tool would be clearer. Macros are hard to debug and hard for others to read.

**2. Missing repetition separators**

```rust
macro_rules! bad_list {
    // Forgot the comma separator
    ( $( $x:expr )* ) => { /* body */ };  // Matches "1 2 3" but not "1, 2, 3"
}

macro_rules! good_list {
    ( $( $x:expr ),* ) => { /* body */ }; // Matches "1, 2, 3"
}
```

**3. Forgetting the semicolon between macro arms**

```rust
macro_rules! example {
    (one) => { 1 }   // Missing semicolon here!
    (two) => { 2 };
}

// Fix: add semicolons after each arm's closing brace
macro_rules! example {
    (one) => { 1 };  // Semicolon
    (two) => { 2 };  // Semicolon
}
```

**4. Expression evaluation in repetitions**

Macro arguments get substituted textually. If you pass a function call, it might get called multiple times.

```rust
macro_rules! double {
    ($x:expr) => { $x + $x };
}

fn side_effect() -> i32 {
    println!("called!");
    5
}

fn main() {
    let result = double!(side_effect());
    // Expands to: side_effect() + side_effect()
    // "called!" prints TWICE, result is 10
    // If you expected it called once, you're in trouble.
}
```

Fix: bind to a variable first.

```rust
macro_rules! double_safe {
    ($x:expr) => {
        {
            let val = $x;
            val + val
        }
    };
}
```

---

## Exercises

**Exercise 1:** Write a `min!` macro that accepts two or more expressions and returns the minimum. It should work like this: `min!(5, 3)` returns 3, and `min!(10, 20, 5, 15)` returns 5. (Hint: use recursion -- a macro can call itself.)

**Exercise 2:** Write a `hash_set!` macro that creates a `HashSet` from a list of values, similar to how `vec!` works. `hash_set![1, 2, 3, 2, 1]` should produce a HashSet containing {1, 2, 3}.

**Exercise 3:** Write a `debug_print!` macro that prints the expression as text along with its value. `debug_print!(2 + 3)` should print `2 + 3 = 5`. (Hint: the `stringify!` macro converts tokens to a string literal.)

**Exercise 4:** Write a macro `impl_display!` that takes a struct name and a format pattern, then generates a `Display` implementation. For example: `impl_display!(Point, "({}, {})", self.x, self.y)` should generate the impl so `format!("{}", point)` works.

**Exercise 5:** Install `cargo-expand` (`cargo install cargo-expand`) and expand the `vec![1, 2, 3]` macro in a simple program. Read the expanded code and write a comment explaining each step the expanded code takes. Then expand a `#[derive(Debug)]` on a simple struct and read what it generates.
