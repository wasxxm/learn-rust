# Lesson 12: Generics -- Write It Once, Use It for Any Type

## What you'll learn
- How to write functions, structs, and enums that work with any type
- Why generics need trait bounds to do anything useful
- The turbofish syntax `::<>`
- Monomorphization and why generics have zero runtime cost

---

## The Problem

You write a function to find the largest `i32` in a list. Then you need the same thing for `f64`. Then for `char`. Do you copy-paste three times?

```rust
fn largest_i32(list: &[i32]) -> &i32 {
    let mut largest = &list[0];
    for item in list {
        if item > largest {
            largest = item;
        }
    }
    largest
}

fn largest_f64(list: &[f64]) -> &f64 {
    // Exact same logic, different type...
    let mut largest = &list[0];
    for item in list {
        if item > largest {
            largest = item;
        }
    }
    largest
}
```

This is painful. Generics solve it.

### Why Generics Exist

Early languages forced a choice: either duplicate code for each type (fast but tedious) or use a catch-all type like `void*` in C or `Object` in Java (flexible but loses type safety and adds runtime overhead). Go did not have generics until version 1.18 in 2022, and the community felt the pain of writing the same function for every type or falling back to `interface{}` with runtime type assertions.

Rust's generics give you both: write the code once AND get full type safety AND pay zero runtime cost. The compiler generates specialized code for each concrete type you use (monomorphization). You get the ergonomics of dynamic typing with the performance of static typing. This is what "zero-cost abstractions" means in practice.

---

## Generic Functions

**Analogy: Generics are like a recipe that works with any ingredient. "Make soup with \<T\>" works whether T is chicken, vegetables, or tofu. The recipe is the same, only the ingredient changes. You write the recipe once, and the kitchen (compiler) prepares specialized versions for each ingredient you actually use.**

```rust
fn largest<T: PartialOrd>(list: &[T]) -> &T {
    let mut largest = &list[0];
    for item in list {
        if item > largest {
            largest = item;
        }
    }
    largest
}

fn main() {
    let numbers = vec![34, 50, 25, 100, 65];
    println!("Largest number: {}", largest(&numbers));

    let chars = vec!['y', 'm', 'a', 'q'];
    println!("Largest char: {}", largest(&chars));
}
```

The `<T>` after the function name says "this function is generic over some type T." Everywhere you see `T` in the signature and body, it stands for whatever concrete type gets plugged in.

### But Wait -- What's That `PartialOrd`?

You might have tried writing `fn largest<T>(list: &[T]) -> &T` without the `PartialOrd` part. The compiler would reject it. Why?

Think about it: if T could be literally anything, how does Rust know you can compare two T values with `>`? What if T is a database connection? You can't compare those.

`T: PartialOrd` is a **trait bound**. It tells Rust: "T can be any type, but it must be a type that supports comparison." We'll cover traits fully in the next lesson. For now, just know that trait bounds are the constraints you put on generic types.

Coming from Python: Python uses duck typing -- if it has a `>` operator, it works, and you find out at runtime if it doesn't. Rust checks at compile time. The trait bound is how you tell the compiler what capabilities T must have.

---

## Generic Structs

You can make structs generic too.

**Analogy: A gift box that can hold any type of item. You design the box once, and it adapts to whatever you put inside.**

```rust
struct Point<T> {
    x: T,
    y: T,
}

fn main() {
    let integer_point = Point { x: 5, y: 10 };
    let float_point = Point { x: 1.0, y: 4.0 };

    // let mixed = Point { x: 5, y: 4.0 }; // ERROR!
    // x and y must be the same type T
}
```

Notice that `Point<T>` requires both `x` and `y` to be the same type. If you need different types, use multiple type parameters.

### Multiple Type Parameters

```rust
struct Point<T, U> {
    x: T,
    y: U,
}

fn main() {
    let mixed = Point { x: 5, y: 4.0 };     // Point<i32, f64>
    let both_int = Point { x: 5, y: 10 };   // Point<i32, i32>
    let both_float = Point { x: 1.0, y: 4.0 }; // Point<f64, f64>
}
```

Don't go overboard. If you have `Struct<A, B, C, D, E>`, you've probably over-generalized. Two or three type parameters is a practical maximum for readability.

---

## Generic Enums -- You Already Know Them

Two of the most important types in Rust are generic enums you've been using since lessons 08 and 09.

```rust
// Option -- "might have a value of type T"
enum Option<T> {
    Some(T),
    None,
}

// Result -- "either a success of type T or an error of type E"
enum Result<T, E> {
    Ok(T),
    Err(E),
}
```

When you write `Option<i32>`, you're filling in the generic parameter with a concrete type. `Some(42)` is an `Option<i32>`. `Some("hello")` is an `Option<&str>`. Same enum definition, different types.

```rust
fn divide(a: f64, b: f64) -> Option<f64> {
    if b == 0.0 {
        None
    } else {
        Some(a / b)
    }
}
```

---

## Generic Methods in impl Blocks

You can add methods to generic structs.

```rust
struct Pair<T> {
    first: T,
    second: T,
}

// Methods that work for ANY T
impl<T> Pair<T> {
    fn new(first: T, second: T) -> Self {
        Pair { first, second }
    }

    fn first(&self) -> &T {
        &self.first
    }
}

// Methods that only work when T can be displayed and compared
impl<T: std::fmt::Display + PartialOrd> Pair<T> {
    fn print_larger(&self) {
        if self.first >= self.second {
            println!("The larger one is: {}", self.first);
        } else {
            println!("The larger one is: {}", self.second);
        }
    }
}

fn main() {
    let p = Pair::new(10, 20);
    println!("First: {}", p.first());
    p.print_larger(); // Works because i32 is Display + PartialOrd

    let p2 = Pair::new(vec![1], vec![2]);
    // p2.print_larger(); // ERROR! Vec doesn't implement Display
    println!("First: {:?}", p2.first()); // But first() still works
}
```

Notice the `impl<T>` syntax. The `<T>` after `impl` declares the type parameter for the whole impl block. Then `Pair<T>` uses that parameter.

### Mixing Concrete and Generic

You can also write impl blocks for specific types only.

```rust
struct Wrapper<T> {
    value: T,
}

// Available for all Wrapper<T>
impl<T> Wrapper<T> {
    fn new(value: T) -> Self {
        Wrapper { value }
    }
}

// Only available for Wrapper<f64>
impl Wrapper<f64> {
    fn round(&self) -> f64 {
        self.value.round()
    }
}

fn main() {
    let w = Wrapper::new(3.14);
    println!("{}", w.round()); // 3

    let w2 = Wrapper::new(42);
    // w2.round(); // ERROR! round() only exists for Wrapper<f64>
}
```

---

## The Turbofish `::<>`

Sometimes Rust can't figure out the concrete type from context. You help it with the turbofish syntax.

**Analogy: Imagine a vending machine that dispenses any type of drink. Usually it can tell what you want from the button you press. But sometimes you need to explicitly say "I want the \<Coffee\> one."**

```rust
fn main() {
    // Rust can't infer the type here -- parse into what?
    // let number = "42".parse(); // ERROR: type annotation needed

    // Turbofish to the rescue
    let number = "42".parse::<i32>().unwrap(); // 42 as i32
    let float = "3.14".parse::<f64>().unwrap(); // 3.14 as f64

    // Also works with collect
    let numbers: Vec<i32> = (0..5).collect();
    // Or equivalently:
    let numbers = (0..5).collect::<Vec<i32>>();

    // With Vec::new, you'd typically annotate the variable type
    let v: Vec<String> = Vec::new();
    // Or use turbofish
    let v = Vec::<String>::new();
}
```

The turbofish appears after the function or method name, before the parentheses: `function_name::<Type>(args)`.

---

## Monomorphization -- Zero-Cost Generics

Here's the best part. Generic code in Rust has **zero runtime cost**.

**Analogy: Imagine you write one blueprint for a house. When someone orders a brick version, the factory produces brick-specific blueprints. When someone orders a wooden version, the factory produces wood-specific blueprints. At construction time, there's no "check which material" step. Each house is built with specialized instructions.**

This process is called monomorphization. At compile time, Rust looks at every concrete type you use with a generic function and generates a specialized version for each one.

```rust
fn add<T: std::ops::Add<Output = T>>(a: T, b: T) -> T {
    a + b
}

fn main() {
    add(1_i32, 2_i32);   // Compiler generates add_i32
    add(1.0_f64, 2.0_f64); // Compiler generates add_f64
}
```

The compiled binary contains two separate functions -- one optimized for `i32` and one for `f64`. There's no indirection, no type checking at runtime, no boxing. It's exactly as fast as if you'd written each version by hand.

Coming from Python: in Python, everything is dynamic. When you call `a + b`, Python looks up the type of `a` at runtime, finds its `__add__` method, and calls it. That lookup has a cost. Rust eliminates this entirely with monomorphization.

**The tradeoff**: more concrete types means more generated code (larger binary). In practice this is rarely a problem, but it's worth knowing.

---

## When Not to Use Generics

Generics are powerful, but don't force them everywhere.

```rust
// Overkill -- this will only ever work with strings
fn print_greeting<T: std::fmt::Display>(name: T) {
    println!("Hello, {}!", name);
}

// Just use &str
fn print_greeting(name: &str) {
    println!("Hello, {}!", name);
}
```

Use generics when you genuinely need the same logic for multiple types. If your function only makes sense for one type, use that type directly.

---

## Common Mistakes

### 1. Forgetting Trait Bounds

```rust
fn print_it<T>(item: T) {
    println!("{}", item); // ERROR! T might not implement Display
}

// Fix: add the bound
fn print_it<T: std::fmt::Display>(item: T) {
    println!("{}", item);
}
```

### 2. Overly Complex Generic Signatures

```rust
// Hard to read
fn process<A: Clone + Debug, B: From<A> + Display, C: Into<B>>(a: A, c: C) { }

// Use a where clause instead
fn process<A, B, C>(a: A, c: C)
where
    A: Clone + Debug,
    B: From<A> + Display,
    C: Into<B>,
{
    // much cleaner
}
```

### 3. Expecting Generics to Work Like Python Duck Typing

```rust
fn do_stuff<T>(item: T) {
    // You can't call ANY methods on item here.
    // T has no known capabilities without trait bounds.
    // item.len(); // ERROR
    // item + item; // ERROR
}
```

In Python, you can call anything and it'll fail at runtime if the method doesn't exist. In Rust, you must declare upfront what T can do using trait bounds.

---

## Exercises

**Exercise 1: Generic Min**
Write a function `fn minimum<T>(list: &[T]) -> &T` that returns a reference to the smallest element. Figure out which trait bound you need. Test it with integers and characters.

**Exercise 2: Generic Stack**
Implement a `Stack<T>` struct using a `Vec<T>` internally. It should have `push`, `pop` (returns `Option<T>`), `peek` (returns `Option<&T>`), and `is_empty` methods. Test it with both `i32` and `String`.

**Exercise 3: Generic Pair with Mixup**
Create a `Pair<T, U>` struct. Implement a method `mixup` that takes another `Pair<V, W>` and returns a new `Pair<T, W>` -- taking the first element from self and the second from the other pair.

```rust
let p1 = Pair { first: 5, second: "hello" };
let p2 = Pair { first: true, second: 3.14 };
let p3 = p1.mixup(p2); // Pair { first: 5, second: 3.14 }
```

**Exercise 4: Type-Specific Methods**
Create a `Container<T>` struct. Add a `new` method for all T. Add a `sum` method that only works when T is a numeric type (hint: use `std::iter::Sum` and `Copy` bounds). Add a `join` method that only works for `Container<String>`.
