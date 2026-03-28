# Lesson 01: Variables and Types

## What you'll learn
- How variables work in Rust (immutable by default)
- The mut keyword and why it exists
- All the scalar types and why there are so many
- Tuples and arrays
- Shadowing -- a trick that looks like mutation but is not
- Constants and how they differ from let

---

## let bindings -- immutable by default

Here is the core idea. Think of a variable as a name tag stuck on a sealed box. You can look inside the box, but you cannot change what is in it. The box is sealed shut.

In Python, you can reassign anything at any time:

```python
x = 5
x = 10  # totally fine
x = "now I'm a string"  # also fine
```

In Rust, once you label a box, you cannot change what is inside unless you explicitly say so.

```rust
fn main() {
    let x = 5;
    x = 10; // ERROR: cannot assign twice to immutable variable
}
```

The compiler will refuse this. It is not a suggestion. Your code will not compile.

Why? Because immutability prevents a whole class of bugs. If a value cannot change, you can reason about your code more easily. You know that once `x` is 5, it stays 5. No surprises.

---

## The mut keyword

If you need a mutable variable, you have to say so explicitly. Think of it as unsealing the box.

```rust
fn main() {
    let mut x = 5;
    println!("x is {}", x);
    x = 10;
    println!("x is now {}", x);
}
```

This compiles fine. The `mut` keyword tells the compiler "I know what I am doing, I need to change this later."

Coming from Python, this feels annoying at first. But it is a feature, not a restriction. When you read someone else's Rust code and you see `let x = 5`, you instantly know x never changes. If you see `let mut x = 5`, you know to watch out -- x will be modified somewhere.

---

## Type inference vs explicit annotations

Rust has type inference. The compiler can usually figure out the type:

```rust
fn main() {
    let x = 5;          // compiler infers i32
    let y = 3.14;       // compiler infers f64
    let active = true;  // compiler infers bool
    let letter = 'A';   // compiler infers char
}
```

But you can also be explicit:

```rust
fn main() {
    let x: i32 = 5;
    let y: f64 = 3.14;
    let active: bool = true;
    let letter: char = 'A';
}
```

Coming from Python, this is like type hints (`x: int = 5`) except Rust actually enforces them. They are not suggestions. If the type does not match, the code does not compile.

When should you be explicit? When the compiler cannot figure it out (it will tell you), or when you want a specific type other than the default.

---

## Scalar types: integers

Here is where Rust and Python diverge sharply. Python has one integer type that can be arbitrarily large. Rust has many, because you control exactly how much memory each number uses.

Think of it like choosing a container size. You would not store a single marble in a shipping container. You would not try to fit a couch in a shoebox. Rust lets you pick the right container.

| Type | Size | Range |
|------|------|-------|
| `i8` | 1 byte | -128 to 127 |
| `i16` | 2 bytes | -32,768 to 32,767 |
| `i32` | 4 bytes | -2.1 billion to 2.1 billion |
| `i64` | 8 bytes | huge |
| `i128` | 16 bytes | astronomical |
| `u8` | 1 byte | 0 to 255 |
| `u16` | 2 bytes | 0 to 65,535 |
| `u32` | 4 bytes | 0 to 4.2 billion |
| `u64` | 8 bytes | huge |
| `u128` | 16 bytes | astronomical |
| `isize` | platform | pointer-sized, signed |
| `usize` | platform | pointer-sized, unsigned |

The `i` prefix means signed (can be negative). The `u` prefix means unsigned (zero and positive only). The number is the bit width.

The default integer type is `i32`. It is a good general-purpose choice.

`isize` and `usize` match your system's pointer size -- 64 bits on a 64-bit system. `usize` is used for indexing into collections.

```rust
fn main() {
    let small: u8 = 255;       // max value for u8
    let negative: i8 = -128;   // min value for i8
    let big: i64 = 9_000_000_000; // underscores for readability
    let index: usize = 0;      // for array indexing
}
```

Notice the underscores in `9_000_000_000`. Rust lets you use underscores in number literals for readability, like commas in everyday numbers.

You can also suffix the type directly on the literal instead of annotating the variable:

```rust
fn main() {
    let a = 42u8;        // u8, no type annotation needed
    let b = 3.14f32;     // f32 instead of the default f64
    let c = 100_000i64;  // i64 with underscores for readability
}
```

This is useful when the compiler cannot infer the type from context.

---

## Scalar types: floats, bools, chars

**Floats** -- two choices: `f32` (single precision) and `f64` (double precision). Default is `f64`.

```rust
fn main() {
    let pi = 3.14159;       // f64 by default
    let approx: f32 = 3.14; // explicit f32
}
```

**Booleans** -- `true` or `false`, that is it. One byte.

```rust
fn main() {
    let is_active: bool = true;
    let is_done = false; // type inferred
}
```

**Characters** -- `char` in Rust is 4 bytes and represents a Unicode scalar value. This is NOT the same as a byte. It can hold any Unicode character.

```rust
fn main() {
    let letter = 'A';
    let emoji = '🦀';  // yes, this is a valid char
    let chinese = '中';
}
```

Note: chars use single quotes. Strings use double quotes. Mixing them up is a compiler error.

---

## Compound types: tuples

A tuple is a fixed-size group of values that can be different types. Think of it like a row in a database -- a person record might be (name, age, active).

```rust
fn main() {
    let person: (&str, i32, bool) = ("Alice", 30, true);

    // Access by index using dot notation (not brackets like Python)
    println!("Name: {}", person.0);
    println!("Age: {}", person.1);
    println!("Active: {}", person.2);

    // Destructuring -- like Python's tuple unpacking
    let (name, age, active) = person;
    println!("{} is {} years old", name, age);
}
```

Coming from Python, tuple access looks odd. Python uses `person[0]`. Rust uses `person.0`. The dot notation is because tuples are not collections in Rust -- they are more like anonymous structs.

The empty tuple `()` is called the "unit type". It means "nothing useful". It is what functions return when they do not return anything. Like `None` in Python, but for types.

---

## Compound types: arrays

Arrays in Rust are fixed-size and every element must be the same type. This is NOT like a Python list. It is closer to a NumPy array.

Think of an array like a row of identical lockers. All the same size, numbered in order, count decided at build time.

```rust
fn main() {
    let numbers: [i32; 5] = [1, 2, 3, 4, 5];

    // Access by index (brackets, like Python)
    println!("First: {}", numbers[0]);
    println!("Last: {}", numbers[4]);

    // Create an array of 10 zeros
    let zeros = [0; 10]; // [value; count]

    // Length
    println!("Length: {}", numbers.len());
}
```

The type annotation `[i32; 5]` means "an array of 5 i32 values". The size is part of the type. `[i32; 5]` and `[i32; 6]` are different types entirely.

If you need a resizable list like Python's `list`, you want `Vec<T>` (a vector). We will cover that later.

```rust
fn main() {
    let numbers = [1, 2, 3, 4, 5];
    // This will PANIC at runtime (crash), not compile error
    // println!("{}", numbers[10]);

    // Rust checks bounds at runtime for array access
}
```

---

## Shadowing

This one trips up newcomers. You CAN redeclare a variable with `let`, even with a different type. But this is NOT mutation. It creates a brand new variable that happens to have the same name.

Think of it like this: you have a name tag that says "x" on a box containing 5. Shadowing rips off the old name tag, throws it on a completely new box containing "hello". The old box still exists (briefly) but nothing points to it anymore.

```rust
fn main() {
    let x = 5;
    let x = x + 1;      // new x shadows old x, value is 6
    let x = x * 2;      // new x shadows that x, value is 12

    println!("x is {}", x); // prints 12
}
```

You can even change the type:

```rust
fn main() {
    let spaces = "   ";         // &str (string)
    let spaces = spaces.len();  // usize (number)
    println!("spaces: {}", spaces); // prints 3
}
```

This would NOT work with `mut`:

```rust
fn main() {
    let mut spaces = "   ";
    spaces = spaces.len(); // ERROR: expected &str, found usize
}
```

With `mut`, you can change the value but not the type. With shadowing, you create a new variable so the type can change.

---

## Constants

Constants are values that are ALWAYS immutable, known at compile time, and must have a type annotation.

```rust
const MAX_PLAYERS: u32 = 100;
const PI: f64 = 3.14159265358979;

fn main() {
    println!("Max players: {}", MAX_PLAYERS);
}
```

How constants differ from `let`:
- `const` must always have a type annotation
- `const` must be set to a constant expression (known at compile time)
- `const` can be declared in any scope, including global
- `const` cannot use `mut`
- `const` uses SCREAMING_SNAKE_CASE by convention

Coming from Python, `const` is like writing `MAX_PLAYERS = 100` in all caps -- except Rust actually enforces it. In Python it is just a convention. In Rust the compiler will stop you from changing it.

---

## Common Mistakes

**Forgetting mut.** You will do this constantly at first.

```rust
fn main() {
    let count = 0;
    count += 1; // ERROR: cannot assign twice to immutable variable `count`
}
```

Fix: `let mut count = 0;`

**Integer overflow.** In debug mode, Rust panics on overflow. In release mode, it wraps around silently. If the compiler can see the overflow at compile time (e.g., `255u8 + 1`), it rejects the code outright. When it happens at runtime through a function call, it panics in debug and wraps in release.

```rust
fn add_one(x: u8) -> u8 {
    x + 1 // panics in debug if x is 255, wraps to 0 in release
}

fn main() {
    println!("{}", add_one(200)); // fine: 201
    // println!("{}", add_one(255)); // PANIC in debug, 0 in release
}
```

If you want wrapping on purpose, use `x.wrapping_add(1)`.

**Tuple vs array confusion.** Tuples use dot notation (`person.0`). Arrays use bracket notation (`numbers[0]`). Tuples can mix types. Arrays cannot.

**Thinking shadowing is mutation.** It is not. Shadowing creates a new variable. Mutation changes an existing one. They look similar but behave differently in terms of memory and ownership (more on this later).

**Using the wrong integer type for indexing.** Array indices must be `usize`. If you have an `i32` and try to index with it, the compiler will complain.

```rust
fn main() {
    let arr = [10, 20, 30];
    let i: i32 = 1;
    // println!("{}", arr[i]); // ERROR: i32 cannot be used to index
    println!("{}", arr[i as usize]); // OK: cast to usize
}
```

---

## Exercises

**Exercise 1:** Create a program that declares an immutable variable `x` with value 10, then tries to change it. Read the compiler error. Then fix it using `mut`.

**Exercise 2:** Create variables of each scalar type: an `i32`, a `u8`, an `f64`, a `bool`, and a `char`. Print them all using `println!` with `{}` placeholders.

**Exercise 3:** Create a tuple representing a book: (title, pages, price). Destructure it into three separate variables and print each one.

**Exercise 4:** Demonstrate shadowing by creating a variable `value` as a string `"42"`, then shadow it by parsing it into an integer. Print both. (Hint: `"42".parse::<i32>().unwrap()`)

**Exercise 5:** What is wrong with this code? Fix it without using `mut`:

```rust
fn main() {
    let x: i32 = 5;
    let x: f64 = x; // this line has a problem
    println!("{}", x);
}
```

(Hint: Rust does not automatically convert between numeric types. Use the `as` keyword to cast explicitly.)
