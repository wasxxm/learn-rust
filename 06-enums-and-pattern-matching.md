# Lesson 06: Enums and Pattern Matching

## What you'll learn
- Enums in Rust are NOT like enums in Python or C -- they are way more powerful
- Enums with data attached to each variant
- Option<T>: Rust's replacement for null
- match expressions and exhaustive pattern matching
- if let, while let, and let else for concise pattern checks
- Patterns, destructuring, guards

---

## Enums: Not What You Think

**Coming from Python:** Python enums are just named constants. `Color.RED = 1`, `Color.BLUE = 2`. Boring. Rust enums are algebraic data types. Each variant can hold completely different data. This is one of Rust's superpowers.

### Basic Enums (Simple Variants)

The simplest form looks like enums from other languages.

```rust
enum Direction {
    North,
    South,
    East,
    West,
}

fn main() {
    let heading = Direction::North;

    match heading {
        Direction::North => println!("Going up"),
        Direction::South => println!("Going down"),
        Direction::East => println!("Going right"),
        Direction::West => println!("Going left"),
    }
}
```

Each variant is accessed through `EnumName::Variant`. No magic numbers.

---

## Enums With Data: The Real Power

**Analogy:** Think of an enum like a package delivery service. A delivery could be a Letter (just a flat envelope with a sender address), a Box (has dimensions and weight), or a Pallet (has a list of boxes). The type "Delivery" covers all these cases, but each case carries completely different stuff inside.

```rust
enum Message {
    Quit,                        // no data
    Echo(String),                // one String
    Move { x: i32, y: i32 },    // named fields, like a struct
    Color(i32, i32, i32),        // three integers
}

fn main() {
    let msg1 = Message::Quit;
    let msg2 = Message::Echo(String::from("hello"));
    let msg3 = Message::Move { x: 10, y: 20 };
    let msg4 = Message::Color(255, 0, 128);
}
```

One type, four completely different shapes. You could NOT do this with a Python enum. In Python you would need a base class with subclasses, or messy dict/tuple hacking.

### Why Rust Has Algebraic Data Types

This idea comes from the ML family of languages (Haskell, OCaml, F#) where it has been battle-tested for decades. The key insight is that real-world data is often "one of several things, each carrying different info." A network response is either Success(data), Timeout, or Error(code, message). Modeling this with classes and inheritance is awkward. Modeling it with enums+data is natural. Rust brought this concept into systems programming, and combined with exhaustive match checking, it eliminates the "I forgot to handle that case" class of bugs. This is one of the features that developers say they miss most when going back to other languages.

### Adding Methods to Enums

Enums get `impl` blocks too, just like structs.

```rust
impl Message {
    fn call(&self) {
        match self {
            Message::Quit => println!("Quitting"),
            Message::Echo(text) => println!("Echo: {}", text),
            Message::Move { x, y } => println!("Moving to ({}, {})", x, y),
            Message::Color(r, g, b) => println!("Color: ({}, {}, {})", r, g, b),
        }
    }
}

fn main() {
    let msg = Message::Echo(String::from("hello"));
    msg.call();
}
```

---

## Option<T>: Goodbye Null, Hello Safety

**The problem with null:** In Python, any variable could be `None`. You forget to check, you get `AttributeError: 'NoneType' has no attribute 'whatever'` at runtime. Tony Hoare, who invented null, called it his "billion dollar mistake."

Rust has no null. Instead, when a value might be absent, you wrap it in `Option<T>`.

**Analogy:** Option is like a gift box. Some(value) means you open the box and find a gift inside. None means the box is empty. But either way, you KNOW you are dealing with a box. You cannot accidentally treat the box as if it were the gift itself.

```rust
enum Option<T> {    // this is built into Rust, you don't define it
    Some(T),
    None,
}
```

```rust
fn find_first_a(s: &str) -> Option<usize> {
    for (i, c) in s.chars().enumerate() {
        if c == 'a' {
            return Some(i);
        }
    }
    None
}

fn main() {
    let result = find_first_a("hello");
    match result {
        Some(index) => println!("Found 'a' at index {}", index),
        None => println!("No 'a' found"),
    }

    let result2 = find_first_a("banana");
    match result2 {
        Some(index) => println!("Found 'a' at index {}", index),
        None => println!("No 'a' found"),
    }
}
```

The compiler forces you to handle both cases. You literally cannot forget to check for None. This alone prevents a huge category of bugs.

**Coming from Python:** Where Python uses `if x is not None`, Rust uses pattern matching. The difference is that Rust makes it a compile-time error to forget the check.

### Using Option in Structs

```rust
struct UserProfile {
    name: String,
    email: String,
    phone: Option<String>,  // phone is optional
}

fn main() {
    let user = UserProfile {
        name: String::from("Waseem"),
        email: String::from("w@example.com"),
        phone: None,  // no phone provided
    };

    match &user.phone {
        Some(number) => println!("Call me at {}", number),
        None => println!("No phone on file"),
    }
}
```

---

## match: The Sorting Machine

**Analogy:** `match` is like a sorting machine at a post office. Every package comes in and gets directed to a specific chute based on its shape and label. The machine MUST have a slot for every possible shape. If you add a new shape and forget to add a slot, the machine refuses to run. That is exhaustive matching.

```rust
fn describe_number(n: i32) -> &'static str {
    match n {
        0 => "zero",
        1 => "one",
        2 => "two",
        3..=9 => "small",
        10..=99 => "medium",
        _ => "big",  // _ is the catch-all, like else
    }
}

fn main() {
    println!("{}", describe_number(0));   // "zero"
    println!("{}", describe_number(5));   // "small"
    println!("{}", describe_number(42));  // "medium"
    println!("{}", describe_number(999)); // "big"
}
```

### Exhaustiveness

If you forget a case, the compiler tells you.

```rust
enum Coin {
    Penny,
    Nickel,
    Dime,
    Quarter,
}

fn value(coin: &Coin) -> u32 {
    match coin {
        Coin::Penny => 1,
        Coin::Nickel => 5,
        // ERROR: non-exhaustive patterns: Dime and Quarter not covered
    }
}
```

This is the compiler watching your back. Add a new variant six months from now and the compiler tells you every match that needs updating.

---

## Pattern Matching Deep Dive

### Destructuring Enum Data

When a variant holds data, you pull it out right in the match arm.

```rust
enum Shape {
    Circle(f64),               // radius
    Rectangle(f64, f64),       // width, height
    Triangle(f64, f64, f64),   // three sides
}

fn area(shape: &Shape) -> f64 {
    match shape {
        Shape::Circle(r) => std::f64::consts::PI * r * r,
        Shape::Rectangle(w, h) => w * h,
        Shape::Triangle(a, b, c) => {
            let s = (a + b + c) / 2.0;
            (s * (s - a) * (s - b) * (s - c)).sqrt()
        }
    }
}

fn main() {
    let shapes = vec![
        Shape::Circle(5.0),
        Shape::Rectangle(4.0, 6.0),
        Shape::Triangle(3.0, 4.0, 5.0),
    ];

    for shape in &shapes {
        println!("Area: {:.2}", area(shape));
    }
}
```

### Multiple Patterns with |

```rust
fn is_vowel(c: char) -> bool {
    match c {
        'a' | 'e' | 'i' | 'o' | 'u' => true,
        'A' | 'E' | 'I' | 'O' | 'U' => true,
        _ => false,
    }
}
```

### Match Guards (Extra Conditions)

Add `if` conditions to match arms for finer control.

```rust
fn classify(n: i32) -> &'static str {
    match n {
        x if x < 0 => "negative",
        0 => "zero",
        x if x % 2 == 0 => "positive even",
        _ => "positive odd",
    }
}
```

### Destructuring Structs in Match

```rust
struct Point { x: i32, y: i32 }

fn describe_point(p: &Point) -> &'static str {
    match p {
        Point { x: 0, y: 0 } => "origin",
        Point { x, y: 0 } => "on x-axis",
        Point { x: 0, y } => "on y-axis",
        _ => "somewhere else",
    }
}
```

### Nested Patterns

Patterns compose naturally.

```rust
fn describe_option_number(opt: Option<i32>) -> String {
    match opt {
        None => String::from("nothing"),
        Some(0) => String::from("zero"),
        Some(n) if n > 0 => format!("positive: {}", n),
        Some(n) => format!("negative: {}", n),
    }
}
```

---

## if let: When You Only Care About One Case

Sometimes you have an Option or enum and only care about one variant. Writing a full match feels verbose.

```rust
// Verbose match
let config_max: Option<u32> = Some(3);
match config_max {
    Some(max) => println!("Max is {}", max),
    _ => (),  // do nothing for None
}

// Cleaner with if let
if let Some(max) = config_max {
    println!("Max is {}", max);
}
```

`if let` is sugar for a match with one arm you care about and one arm that does nothing. You can add an `else` block too:

```rust
if let Some(max) = config_max {
    println!("Max is {}", max);
} else {
    println!("No max configured");
}
```

---

## while let: Loop Until the Pattern Stops Matching

Useful for iterating until an Option becomes None.

```rust
fn main() {
    let mut stack = vec![1, 2, 3, 4, 5];

    while let Some(top) = stack.pop() {
        println!("Popped: {}", top);
    }
    // prints 5, 4, 3, 2, 1 (pop returns None when empty, loop ends)
}
```

---

## let else: Early Return on Mismatch

Sometimes you want to extract a value from a pattern and bail out if it does not match. `let else` does exactly that. The else branch must diverge -- meaning it must `return`, `break`, `continue`, or `panic!`.

```rust
fn process(value: Option<i32>) -> i32 {
    let Some(n) = value else {
        println!("No value provided");
        return -1;
    };
    // n is now in scope here, no nesting needed
    n * 2
}
```

Coming from Python, this replaces the pattern `if x is None: return`. It keeps your code flat instead of nesting inside `if let` blocks.

---

## Common Mistakes

### Forgetting to handle all variants

The compiler catches this, but sometimes people add `_ => ()` to silence it. Do not do that unless you truly want to ignore all other cases. If you add a new variant later, the catch-all will silently swallow it.

### Not destructuring

```rust
// Bad: you have the data, use it
match msg {
    Message::Echo(_) => println!("Got an echo"),  // throws away the text!
}

// Good: pull out what you need
match msg {
    Message::Echo(text) => println!("Echo: {}", text),
}
```

### Forgetting that match arms are expressions

Match is an expression. It returns a value. Use it that way.

```rust
let description = match direction {
    Direction::North => "up",
    Direction::South => "down",
    Direction::East => "right",
    Direction::West => "left",
};
```

---

## Exercises

**Exercise 1:** Create an enum `TrafficLight` with variants `Red`, `Yellow`, `Green`. Write a function `duration(light: &TrafficLight) -> u32` that returns how many seconds each light lasts (Red: 60, Yellow: 5, Green: 45). Use match.

**Exercise 2:** Model a `WebEvent` enum with variants: `PageLoad`, `KeyPress(char)`, `Click { x: i64, y: i64 }`, `Paste(String)`. Write an `inspect` function that prints a human-readable description of each event.

**Exercise 3:** Write a function `divide(a: f64, b: f64) -> Option<f64>` that returns `None` if `b` is zero, and `Some(a / b)` otherwise. Use it in main with both `match` and `if let`.

**Exercise 4:** Create an enum `Expr` that represents simple math expressions: `Number(f64)`, `Add(Box<Expr>, Box<Expr>)`, `Mul(Box<Expr>, Box<Expr>)`. Write an `eval` function that recursively evaluates the expression. (Hint: `Box` lets you have recursive types. We will cover it in detail later. For now, just use it.)

**Exercise 5:** Build a small "todo" system. Create an enum `TodoAction` with variants `Add(String)`, `Complete(usize)`, `List`, `Remove(usize)`. Write a function `process_action` that takes a `&TodoAction` and a `&mut Vec<(String, bool)>` and performs the appropriate operation. Write a main that processes a series of actions.
