# Lesson 13: Traits -- Defining Shared Behavior

## What you'll learn
- How to define and implement traits
- Trait bounds, default implementations, and where clauses
- Static dispatch (generics) vs dynamic dispatch (dyn)
- The most important standard library traits
- Derive macros and operator overloading

---

## What is a Trait?

**Analogy: A trait is like a job requirement on a posting. "Must be able to swim" is a trait. Fish, humans, and dogs all swim differently, but they all satisfy the requirement. The employer doesn't care HOW you swim, just that you can.**

Coming from Python: traits combine the roles of abstract base classes (`ABC`), protocols (`Protocol` from typing), and mixins. They define a set of methods a type must implement to satisfy a contract.

### Why Traits Instead of Inheritance

Most OOP languages use class inheritance. You make a base class Animal, then Dog extends Animal, then GuideDog extends Dog. This creates deep hierarchies that become brittle over time. Change the base class and every subclass might break. This is the "fragile base class" problem. Add multiple inheritance and you get the diamond problem (Python handles it with MRO, C++ with virtual inheritance -- both are messy).

Rust chose traits because they give you composition over inheritance. Instead of asking "what IS this thing?" (a Dog is an Animal), you ask "what can this thing DO?" (this thing can Swim, can Bark, can Display). Types can implement as many traits as they want. There is no hierarchy. There is no diamond problem. This idea comes from Haskell's type classes and has proven to be more flexible and safer than inheritance for systems programming. Once you get used to traits, inheritance feels clunky.

---

## Defining and Implementing a Trait

```rust
trait Summary {
    fn summarize(&self) -> String;
}

struct Article { title: String, author: String }
struct Tweet { username: String, text: String }

impl Summary for Article {
    fn summarize(&self) -> String {
        format!("{} by {}", self.title, self.author)
    }
}

impl Summary for Tweet {
    fn summarize(&self) -> String {
        format!("@{}: {}", self.username, self.text)
    }
}

fn main() {
    let a = Article { title: "Rust is Great".into(), author: "Alice".into() };
    let t = Tweet { username: "bob".into(), text: "Traits are cool".into() };
    println!("{}", a.summarize()); // "Rust is Great by Alice"
    println!("{}", t.summarize()); // "@bob: Traits are cool"
}
```

The trait defines the contract. Each `impl Trait for Type` block fulfills it.

---

## Default Implementations

Sometimes you want a reasonable default that types can override.

**Analogy: A job posting says "Must be able to communicate." The default is "speaks English." Candidates who speak other languages can override, but English is assumed otherwise.**

```rust
trait Summary {
    fn summarize_author(&self) -> String; // Required

    fn summarize(&self) -> String { // Default
        format!("(Read more from {}...)", self.summarize_author())
    }
}

struct Tweet { username: String }

impl Summary for Tweet {
    fn summarize_author(&self) -> String {
        format!("@{}", self.username)
    }
    // summarize() uses the default
}

struct Article { title: String, author: String }

impl Summary for Article {
    fn summarize_author(&self) -> String { self.author.clone() }

    fn summarize(&self) -> String { // Override the default
        format!("{} -- by {}", self.title, self.author)
    }
}
```

---

## Trait Bounds -- "Accepts Anything That Can..."

This is where traits become truly powerful. Write functions that accept any type implementing a certain trait.

**Analogy: A pool party invitation says "bring any pet that can swim." Dog, duck, fish -- doesn't matter. The only requirement is the swimming ability.**

```rust
// Short syntax
fn notify(item: &impl Summary) {
    println!("Breaking: {}", item.summarize());
}

// Full generic syntax (equivalent)
fn notify<T: Summary>(item: &T) {
    println!("Breaking: {}", item.summarize());
}
```

The full syntax matters when you need the same type in multiple places:

```rust
// Both parameters must be the SAME type
fn compare<T: Summary>(a: &T, b: &T) { }

// Parameters can be DIFFERENT types (both implementing Summary)
fn compare(a: &impl Summary, b: &impl Summary) { }
```

### Multiple Bounds and Where Clauses

```rust
use std::fmt::Display;

// item must implement BOTH Summary and Display
fn notify<T: Summary + Display>(item: &T) {
    println!("{} -- {}", item, item.summarize());
}

// When bounds get complex, use a where clause
fn some_function<T, U>(t: &T, u: &U) -> String
where
    T: Display + Clone,
    U: Clone + Summary,
{
    format!("{}", t)
}
```

### Returning impl Trait

```rust
fn create_summary() -> impl Summary {
    Tweet { username: String::from("bot") }
}
```

The caller just knows it implements Summary. But the function must return exactly one concrete type -- you can't return Article sometimes and Tweet other times.

---

## Trait Objects -- Dynamic Dispatch with `dyn`

What if you need a collection of different types all implementing the same trait?

**Analogy: A talent show with singers, dancers, and comedians. The organizer just calls "perform!" on each. The specific act is looked up at showtime (runtime), not when the schedule was printed (compile time).**

```rust
trait Animal {
    fn speak(&self) -> String;
}

struct Dog;
struct Cat;
impl Animal for Dog { fn speak(&self) -> String { "Woof!".into() } }
impl Animal for Cat { fn speak(&self) -> String { "Meow!".into() } }

fn main() {
    let animals: Vec<Box<dyn Animal>> = vec![
        Box::new(Dog), Box::new(Cat), Box::new(Dog),
    ];
    for animal in &animals {
        println!("{}", animal.speak());
    }
}
```

`Box<dyn Animal>` is a trait object. `dyn` means "figure out the concrete type at runtime."

### Static vs Dynamic Dispatch

**Static (generics):** compiler generates specialized code per type. Fast. No runtime cost. Can't mix types.

**Dynamic (`dyn`):** compiler inserts a vtable lookup at runtime. Tiny overhead. CAN mix types.

Rule of thumb: start with generics. Use `dyn` only when you need heterogeneous collections or plugin-style architectures.

---

## Essential Standard Library Traits

These come up constantly. Here's a quick reference.

| Trait | What it does | How you get it |
|---|---|---|
| `Debug` | `{:?}` formatting for programmers | `#[derive(Debug)]` |
| `Display` | `{}` formatting for users | Manual impl only |
| `Clone` | Explicit deep copy via `.clone()` | `#[derive(Clone)]` |
| `Copy` | Implicit copy on assignment (small types) | `#[derive(Copy, Clone)]` |
| `PartialEq` / `Eq` | `==` and `!=` comparisons | `#[derive(PartialEq, Eq)]` |
| `PartialOrd` / `Ord` | `<`, `>`, sorting | `#[derive(PartialOrd, Ord)]` |
| `Hash` | Usable as HashMap key | `#[derive(Hash)]` |
| `Default` | Sensible zero/empty value | `#[derive(Default)]` |
| `From` / `Into` | Type conversions | Manual impl for `From` |

`Partial` vs full: `f64` is `PartialEq` but not `Eq` because NaN != NaN. If your type has no such weirdness, derive both.

Implement `From<A> for B` and you get `Into<B> for A` for free. The direction matters -- `From` describes how to create your type, `Into` lets the source type convert itself:

```rust
struct Score(u32);

impl From<u32> for Score {
    fn from(val: u32) -> Self { Score(val) }
}

let s: Score = 42.into(); // Works because From is implemented
```

### Display Example

```rust
use std::fmt;

struct Point { x: f64, y: f64 }

impl fmt::Display for Point {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "({}, {})", self.x, self.y)
    }
}
// println!("{}", point); -> (1, 2)
```

---

## The Derive Macro

For common traits, Rust auto-generates the implementation.

```rust
#[derive(Debug, Clone, PartialEq, Eq, Hash, Default)]
struct User { name: String, age: u32, active: bool }

fn main() {
    let u1 = User::default();
    let u2 = u1.clone();
    println!("{:?}", u2);
    assert_eq!(u1, u2);
}
```

External crates add more derivable traits (like serde's `Serialize` / `Deserialize`).

---

## Operator Overloading

Define what `+`, `-`, `*`, `[]` mean for your types via traits in `std::ops`.

```rust
use std::ops::Add;

#[derive(Debug, Copy, Clone)]
struct Vector2D { x: f64, y: f64 }

impl Add for Vector2D {
    type Output = Vector2D;
    fn add(self, other: Vector2D) -> Vector2D {
        Vector2D { x: self.x + other.x, y: self.y + other.y }
    }
}

fn main() {
    let v3 = Vector2D { x: 1.0, y: 2.0 } + Vector2D { x: 3.0, y: 4.0 };
    println!("{:?}", v3); // Vector2D { x: 4.0, y: 6.0 }
}
```

Coming from Python: this is like `__add__`, `__mul__`, `__getitem__`. Same idea, different syntax.

---

## The Orphan Rule

You can implement a trait for a type only if the trait or the type belongs to your crate.

```rust
// OK: your trait, external type
trait MyTrait { fn foo(&self); }
impl MyTrait for Vec<i32> { fn foo(&self) { } }

// OK: external trait, your type
struct MyType;
impl std::fmt::Display for MyType {
    fn fmt(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result {
        write!(f, "MyType")
    }
}

// ERROR: external trait, external type
// impl Display for Vec<i32> { } // Neither is yours!
```

Why? Two crates could define conflicting implementations. The orphan rule prevents that. Workaround: wrap the external type in a newtype.

```rust
struct MyString(String);
impl std::fmt::Display for MyString {
    fn fmt(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result {
        write!(f, "Custom: {}", self.0)
    }
}
```

---

## Common Mistakes

### 1. Forgetting to Import a Trait

```rust
let mut buf = Vec::new();
// buf.write_all(b"hello"); // ERROR! Method not found.

use std::io::Write; // Must import the trait!
buf.write_all(b"hello").unwrap(); // Now it works
```

The method exists on the type, but Rust won't let you call it unless the trait is in scope.

### 2. Using dyn When Generics Would Do

```rust
// Unnecessary overhead
fn process(item: &dyn Summary) { }

// Better -- zero cost, same flexibility
fn process(item: &impl Summary) { }
```

Reserve `dyn` for when you truly need mixed types at runtime.

---

## Exercises

**Exercise 1: Define and Implement**
Create a trait `Describable` with `fn describe(&self) -> String`. Implement it for three structs (`Book`, `Movie`, `Song`). Write a function accepting `&impl Describable` and printing the description.

**Exercise 2: Default Implementation**
Create a trait `Greetable` with a required `fn name(&self) -> &str` and a default `fn greet(&self) -> String` returning "Hello, I'm {name}". Implement it for two types. Override the default in one.

**Exercise 3: Trait Objects Collection**
Using `Describable` from Exercise 1, create a `Vec<Box<dyn Describable>>` with mixed types. Iterate and print all descriptions.

**Exercise 4: Operator Overloading**
Create a `Money` struct with `amount: f64` and `currency: String`. Implement `Add` so adding two `Money` with the same currency works but panics if currencies differ. Implement `Display` to print like "$42.50".

**Exercise 5: Standard Traits Practice**
Create a `Temperature` struct storing Celsius. Derive `Debug`, `Clone`, `PartialEq`, `PartialOrd`. Implement `Display` to show "23.5C". Implement `From<f64>` for easy construction. Write a function taking `&[Temperature]` that returns the highest value.
