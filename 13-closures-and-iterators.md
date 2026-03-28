# Lesson 13: Closures and Iterators

## What you'll learn
- What closures are and how they capture variables
- The three Fn traits: Fn, FnMut, FnOnce
- Using closures as function parameters and return values
- The Iterator trait and how lazy evaluation works
- Iterator adaptors (map, filter, etc.) and consumers (collect, sum, etc.)
- How to chain iterators for expressive, zero-cost data processing

---

## Part 1: Closures

### What Is a Closure?

Coming from Python, you already know closures. A nested function that captures variables from its enclosing scope is a closure.

```python
def make_adder(x):
    def add(y):       # <-- closure, captures x
        return x + y
    return add
```

Rust closures work the same way. But Rust cares about HOW the closure captures variables because of ownership rules.

### The Room Analogy

A closure is like a function that remembers the room it was created in. It can grab things from that room and use them later. A regular function has amnesia -- it only knows what you hand it as arguments. A closure has a memory of its birthplace.

### Closure Syntax

Rust closures use pipes `|` instead of parentheses for parameters.

```rust
fn main() {
    let add_one = |x| x + 1;                    // type inferred
    let add_two = |x: i32| -> i32 { x + 2 };    // explicit types
    let calculate = |x: i32, y: i32| {           // multi-line
        let sum = x + y;
        sum * 2
    };
    println!("{} {} {}", add_one(5), add_two(5), calculate(3, 4)); // 6 7 14
}
```

Unlike regular functions, closures infer their parameter and return types from usage. But once inferred, the types are locked in. If you call `identity("hello")`, it becomes a `&str -> &str` closure and won't accept integers.

### Capturing Variables

Here is where Rust closures get interesting. Closures can capture variables from their environment in three ways.

```rust
fn main() {
    let name = String::from("Alice");
    let greeting = || println!("Hello, {}", name); // captures name by reference
    greeting();
    println!("Name still usable: {}", name); // name is still valid
}
```

### The Three Fn Traits: A Tool Analogy

Think of the closure as a worker who needs tools from a shared workshop.

- **Fn** -- borrows a tool from the workshop. Reads it, uses it, puts it back. Can do this many times. Other workers can also borrow tools while this one does.
- **FnMut** -- borrows a tool and modifies it. Sharpens the blade, adjusts the settings. Can do this many times, but needs exclusive access while working.
- **FnOnce** -- takes the tool out of the workshop entirely. Uses it up, maybe breaks it apart for pieces. Can only do this once because the tool is gone.

```rust
fn main() {
    let name = String::from("Alice");

    // Fn: borrows name by reference (read-only)
    let greet = || println!("Hi, {}", name);
    greet();
    greet(); // can call multiple times

    // FnMut: borrows by mutable reference
    let mut count = 0;
    let mut increment = || {
        count += 1;
        println!("Count: {}", count);
    };
    increment(); // Count: 1
    increment(); // Count: 2

    // FnOnce: takes ownership
    let name2 = String::from("Bob");
    let consume = || {
        let moved = name2; // moves name2 into the closure body
        println!("Consumed: {}", moved);
    };
    consume();
    // consume(); // ERROR: can't call again, name2 was moved
}
```

### The move Keyword

Sometimes you want the closure to take ownership even if it could just borrow. The `move` keyword forces this.

```rust
fn main() {
    let name = String::from("Alice");
    let greeting = move || println!("Hello, {}", name);
    greeting();
    // println!("{}", name); // ERROR: name was moved into the closure
}
```

This is essential when sending closures to other threads (covered in lesson 15). The thread might outlive the current scope, so borrowing is not safe. Moving ensures the closure owns its data.

### Closures as Function Parameters and Return Values

Accept closures with `impl Fn`. Use `Fn` for read-only, `FnMut` for mutating, `FnOnce` for consuming.

```rust
fn apply_twice(f: impl Fn(i32) -> i32, x: i32) -> i32 {
    f(f(x))
}

fn make_adder(x: i32) -> impl Fn(i32) -> i32 {
    move |y| x + y  // move so the closure owns x
}

fn main() {
    println!("{}", apply_twice(|x| x * 2, 3)); // 12
    let add_five = make_adder(5);
    println!("{}", add_five(3)); // 8
}
```

The `move` in `make_adder` is required. Without it, `x` would be borrowed from the function's stack frame which gets destroyed on return.

---

## Part 2: Iterators

### The Bookmark Analogy

An iterator is like a bookmark in a book. It remembers where you are and gives you the next page each time you ask. It is lazy. It doesn't read the whole book in advance. It only reads the next page when you turn to it.

Coming from Python, you already use iterators all the time. `range(10)` is lazy. `map(fn, list)` is lazy in Python 3. Rust iterators work the same way, but they are a core part of the language.

### The Iterator Trait

The entire iterator system is built on one trait with one required method.

```rust
pub trait Iterator {
    type Item;
    fn next(&mut self) -> Option<Self::Item>;
}
```

Call `next()` and you get `Some(value)` or `None` when the iterator is done. That is it. Everything else is built on top of this.

```rust
fn main() {
    let v = vec![1, 2, 3];
    let mut iter = v.iter();

    println!("{:?}", iter.next()); // Some(1)
    println!("{:?}", iter.next()); // Some(2)
    println!("{:?}", iter.next()); // Some(3)
    println!("{:?}", iter.next()); // None
}
```

### Three Ways to Create Iterators

```rust
fn main() {
    let v = vec![1, 2, 3];

    // .iter() -- borrows each element as &T
    for val in v.iter() {
        println!("{}", val); // val is &i32
    }

    // .iter_mut() -- borrows each element as &mut T
    let mut v2 = vec![1, 2, 3];
    for val in v2.iter_mut() {
        *val *= 2; // modify in place
    }
    println!("{:?}", v2); // [2, 4, 6]

    // .into_iter() -- takes ownership, consumes the collection
    let v3 = vec![1, 2, 3];
    for val in v3.into_iter() {
        println!("{}", val); // val is i32 (owned)
    }
    // v3 is gone now, can't use it
}
```

A `for` loop automatically calls `.into_iter()`. So `for val in v` is the same as `for val in v.into_iter()`.

### Iterator Adaptors: Lazy Transforms

Adaptors transform an iterator into another iterator. They are lazy -- nothing happens until you consume the result.

```rust
fn main() {
    let v = vec![1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

    // map: transform each element
    let doubled: Vec<i32> = v.iter().map(|x| x * 2).collect();
    println!("{:?}", doubled); // [2, 4, 6, 8, 10, 12, 14, 16, 18, 20]

    // filter: keep elements that pass a test
    let evens: Vec<&i32> = v.iter().filter(|x| **x % 2 == 0).collect();
    println!("{:?}", evens); // [2, 4, 6, 8, 10]

    // enumerate: add index
    for (i, val) in v.iter().enumerate().take(3) {
        println!("Index {}: {}", i, val);
    }

    // zip: combine two iterators
    let names = vec!["Alice", "Bob"];
    let scores = vec![95, 87];
    let paired: Vec<_> = names.iter().zip(scores.iter()).collect();
    println!("{:?}", paired); // [("Alice", 95), ("Bob", 87)]

    // take, skip, chain, flatten
    let first_three: Vec<&i32> = v.iter().take(3).collect();  // [1, 2, 3]
    let skip_seven: Vec<&i32> = v.iter().skip(7).collect();   // [8, 9, 10]
    let chained: Vec<i32> = vec![1, 2].into_iter().chain(vec![3, 4]).collect();
    let flat: Vec<i32> = vec![vec![1, 2], vec![3]].into_iter().flatten().collect();
}
```

### Consumers: Force Execution

Consumers call `next()` repeatedly and produce a final value.

```rust
fn main() {
    let v = vec![1, 2, 3, 4, 5];

    let total: i32 = v.iter().sum();           // 15
    let count = v.iter().count();               // 5
    let has_even = v.iter().any(|x| x % 2 == 0);      // true
    let all_positive = v.iter().all(|x| *x > 0);      // true
    let first_even = v.iter().find(|x| **x % 2 == 0); // Some(2)

    // fold: like Python's functools.reduce with an initial value
    let product = v.iter().fold(1, |acc, x| acc * x);  // 120
    println!("Sum={}, Product={}", total, product);
}
```

### Chaining: The Real Power

The magic of iterators is chaining adaptors together. Each step is lazy, and the whole chain compiles down to a single efficient loop.

```rust
fn main() {
    let words = vec!["hello", "world", "foo", "bar", "rust", "is", "great"];

    let result: String = words
        .iter()
        .filter(|w| w.len() > 3)
        .map(|w| w.to_uppercase())
        .collect::<Vec<String>>()
        .join(", ");

    println!("{}", result); // HELLO, WORLD, RUST, GREAT
}
```

### collect and the Turbofish

When `collect` doesn't know what type to produce, use a type annotation or the turbofish `::<>` syntax.

```rust
fn main() {
    let v = vec![1, 2, 3];
    let a: Vec<i32> = v.iter().map(|x| x * 2).collect();       // type on variable
    let b = v.iter().map(|x| x * 2).collect::<Vec<i32>>();     // turbofish
    let c = v.iter().map(|x| x * 2).collect::<Vec<_>>();       // partial turbofish
}
```

### Performance: Zero-Cost Abstractions

Iterator chains compile to the same machine code as a hand-written loop. The compiler inlines everything. This is a core Rust promise: abstractions don't cost performance.

### Why Closures and Iterators Are Central to Rust

In many languages, closures and iterators are nice-to-haves. In Rust, they are fundamental to writing idiomatic code. Closures let you pass behavior around without the overhead of defining named functions for every small operation. Iterators replace error-prone manual indexing loops with composable, readable chains. The combination -- filter, map, fold with closures -- is borrowed from functional programming (Haskell, ML) and is the standard way to process data in Rust. Because Rust guarantees zero-cost abstractions through monomorphization, you never pay a performance penalty for using this style over raw loops.

### Implementing Iterator for Custom Types

```rust
struct Countdown {
    value: u32,
}

impl Countdown {
    fn new(start: u32) -> Self {
        Countdown { value: start }
    }
}

impl Iterator for Countdown {
    type Item = u32;

    fn next(&mut self) -> Option<Self::Item> {
        if self.value == 0 {
            None
        } else {
            self.value -= 1;
            Some(self.value + 1)
        }
    }
}

fn main() {
    let countdown = Countdown::new(5);
    let nums: Vec<u32> = countdown.collect();
    println!("{:?}", nums); // [5, 4, 3, 2, 1]

    // Now you get ALL iterator methods for free
    let sum: u32 = Countdown::new(5).sum();
    println!("Sum: {}", sum); // 15

    let evens: Vec<u32> = Countdown::new(10).filter(|x| x % 2 == 0).collect();
    println!("{:?}", evens); // [10, 8, 6, 4, 2]
}
```

---

## Common Mistakes

**Mistake 1: Forgetting iterators are lazy**

```rust
fn main() {
    let v = vec![1, 2, 3];
    v.iter().map(|x| {
        println!("{}", x); // This NEVER prints!
        x * 2
    });
    // Nothing happens because nobody consumed the iterator.
    // The compiler will warn: "unused `Map` that must be used"
}
```

Fix: consume with `collect()`, `for_each()`, or a `for` loop.

**Mistake 2: Double reference in filter closures**

```rust
fn main() {
    let v = vec![1, 2, 3, 4, 5];
    // .iter() yields &i32, and filter passes &&i32 to the closure
    let evens: Vec<&i32> = v.iter().filter(|x| **x % 2 == 0).collect();
    // You need **x because x is &&i32
}
```

This happens because `iter()` gives `&i32`, and `filter` passes a reference to each item, making it `&&i32`. Use `**x` to get the actual number.

**Mistake 3: Moving captured variables unintentionally**

```rust
fn main() {
    let name = String::from("Alice");
    let closures: Vec<Box<dyn Fn()>> = vec![
        Box::new(|| println!("{}", name)),  // borrows name
        // Box::new(|| println!("{}", name)), // second borrow is fine
    ];
    // But with move:
    // Box::new(move || println!("{}", name)) // name is GONE after this
}
```

---

## Exercises

**Exercise 1:** Write a closure that captures a `Vec<String>` and returns a new vector with all strings converted to uppercase. Call it twice to verify it works as `Fn` (not FnOnce).

**Exercise 2:** Write a function `apply_all` that takes a vector of integers and a closure, applies the closure to each element, and returns a new vector with the results. Use iterator methods, not a for loop.

**Exercise 3:** Given a vector of sentences (strings), use iterator chaining to: filter out sentences shorter than 5 words, convert remaining sentences to uppercase, collect into a Vec<String>.

**Exercise 4:** Implement the `Iterator` trait for a struct `FibSequence` that generates Fibonacci numbers. Use `.take(10).collect()` to get the first 10 Fibonacci numbers.

**Exercise 5:** Rewrite this imperative code using iterator chains:
```rust
let mut result = Vec::new();
for i in 0..100 {
    if i % 3 == 0 && i % 5 == 0 {
        result.push(i);
    }
}
```
