# Lesson 16: Smart Pointers

## What you'll learn
- What makes a pointer "smart"
- Box<T> for heap allocation
- Deref and Drop traits
- Rc<T> for shared ownership
- RefCell<T> for interior mutability
- When to use which smart pointer

---

## What Is a Smart Pointer?

A regular reference is like knowing someone's address. You can visit them, but you have no control over the house. A smart pointer is like having their address PLUS automatic services -- like forwarding mail when they move or demolishing the house when the last tenant leaves.

In technical terms, smart pointers are structs that act like references but also own the data they point to and have extra behavior (like automatic cleanup or reference counting).

Coming from Python: every Python object is heap-allocated with reference counting behind the scenes. `a = [1, 2, 3]` allocates on the heap and tracks how many variables point to it. Rust makes you choose explicitly.

### Why Smart Pointers Exist in Rust

In Python and Java, every object lives on the heap with hidden reference counting or garbage collection. You never think about it but you always pay for it -- even for data that could live cheaply on the stack. In C, you manually manage heap memory with malloc/free, which is fast but error-prone.

Rust's default is stack allocation, which is fast and automatically cleaned up. But sometimes you genuinely need heap allocation: recursive types, shared ownership, or large data. Smart pointers are Rust's way of giving you explicit, opt-in heap management with automatic cleanup. You only pay for what you use. Box, Rc, Arc, RefCell -- each solves a specific problem, and you pick the one that matches your situation. This is Rust's philosophy: make the costs visible and let the programmer choose.

## Box<T>: Put It on the Heap

### The Storage Unit Analogy

Box is like renting a storage unit. Your variable holds the key (a pointer on the stack), and the stuff is in the unit (on the heap). When you lose the key (the variable goes out of scope), the unit is automatically emptied.

```rust
fn main() {
    let x = Box::new(5);       // 5 is stored on the heap
    println!("x = {}", x);     // you use it like a normal value
}   // x goes out of scope, heap memory is freed
```

### When to Use Box

**1. Recursive types.** A type that contains itself has infinite size. Box gives it a known size (pointer size).

```rust
// This won't compile -- infinite size
// enum List {
//     Cons(i32, List),
//     Nil,
// }

// This works -- Box has a fixed size
enum List {
    Cons(i32, Box<List>),
    Nil,
}

use List::{Cons, Nil};

fn main() {
    let list = Cons(1, Box::new(Cons(2, Box::new(Cons(3, Box::new(Nil))))));
    // A linked list: 1 -> 2 -> 3 -> Nil
}
```

**2. Large data you don't want on the stack.**

```rust
fn main() {
    // 1 million integers -- better on the heap
    let big_data = Box::new([0u8; 1_000_000]);
    println!("First byte: {}", big_data[0]);
}
```

**3. Trait objects.** When you need a value of "some type that implements this trait" but don't know the concrete type at compile time.

```rust
fn main() {
    let shapes: Vec<Box<dyn std::fmt::Display>> = vec![
        Box::new(42),
        Box::new("hello"),
        Box::new(3.14),
    ];
    for shape in &shapes {
        println!("{}", shape);
    }
}
```

## The Deref Trait: Smart Pointers Pretend to Be References

The `Deref` trait lets you use `*` on a smart pointer as if it were a regular reference.

```rust
fn main() {
    let x = 5;
    let y = Box::new(x);

    assert_eq!(5, *y); // * "dereferences" the Box to get the inner value
}
```

### Deref Coercion: Automatic Conversion

Rust automatically converts between reference types when `Deref` is implemented. This is why you can pass a `&String` to a function that expects `&str`.

```rust
fn greet(name: &str) {
    println!("Hello, {}", name);
}

fn main() {
    let name = Box::new(String::from("Alice"));
    greet(&name);
    // Rust converts: &Box<String> -> &String -> &str
    // All automatic thanks to Deref coercion
}
```

This chain works because `Box<String>` derefs to `String`, and `String` derefs to `str`. Each step happens automatically.

## The Drop Trait: Cleanup on Exit

The `Drop` trait lets you run custom code when a value goes out of scope. Like Python's `__del__` but reliable. Rust guarantees `drop` runs when the owner goes out of scope.

```rust
struct DatabaseConnection {
    url: String,
}

impl Drop for DatabaseConnection {
    fn drop(&mut self) {
        println!("Closing connection to {}", self.url);
    }
}

fn main() {
    let conn = DatabaseConnection {
        url: String::from("postgres://localhost/mydb"),
    };
    println!("Connection open");
} // "Closing connection to postgres://localhost/mydb" prints here
```

You can force early cleanup with `std::mem::drop`:

```rust
fn main() {
    let conn = DatabaseConnection {
        url: String::from("postgres://localhost/mydb"),
    };
    println!("Connection open");
    drop(conn); // force cleanup now
    println!("Connection closed, doing other work...");
}
```

## Rc<T>: Shared Ownership

### The Shared Netflix Account Analogy

Rc is like a shared Netflix account. Multiple people can watch (read the data) at the same time. The account stays active as long as at least one person uses it. When the last person cancels, the account is deleted.

In ownership terms, Rc lets multiple parts of your code own the same data. The data is only cleaned up when the last owner is gone.

```rust
use std::rc::Rc;

fn main() {
    let data = Rc::new(vec![1, 2, 3]);

    let a = Rc::clone(&data); // reference count: 2
    let b = Rc::clone(&data); // reference count: 3

    println!("Count after cloning: {}", Rc::strong_count(&data)); // 3
    println!("Data from a: {:?}", a);
    println!("Data from b: {:?}", b);
}
// all three go out of scope, count hits 0, data is freed
```

`Rc::clone` is cheap. It just increments a counter. It does NOT deep-copy the data.

### When to Use Rc

Rc shines when multiple parts of your program need to read the same data and you can't determine a single owner at compile time. Think graph structures where multiple edges point to the same node.

```rust
use std::rc::Rc;

#[derive(Debug)]
struct Node {
    value: i32,
    children: Vec<Rc<Node>>,
}

fn main() {
    let shared_child = Rc::new(Node { value: 3, children: vec![] });

    let parent1 = Node {
        value: 1,
        children: vec![Rc::clone(&shared_child)],
    };
    let parent2 = Node {
        value: 2,
        children: vec![Rc::clone(&shared_child)],
    };

    println!("Parent1: {:?}", parent1);
    println!("Parent2: {:?}", parent2);
    println!("Shared child ref count: {}", Rc::strong_count(&shared_child));
}
```

**Important: Rc is single-threaded only.** It does not use atomic operations. If you need shared ownership across threads, use `Arc<T>` (covered in lesson 17).

## RefCell<T>: Interior Mutability

### The Safety Deposit Box Analogy

RefCell is like a safety deposit box with a guard. The box looks immutable from the outside, but the guard lets you open it and modify the contents. The rule: only one person can modify at a time. If two people try to modify simultaneously, the guard panics and shuts everything down.

Normally, Rust checks borrow rules at compile time. RefCell checks them at runtime instead. You trade compile-time safety for flexibility.

```rust
use std::cell::RefCell;

fn main() {
    let data = RefCell::new(vec![1, 2, 3]);

    // Immutable borrow
    {
        let borrowed = data.borrow();
        println!("Data: {:?}", borrowed);
    } // borrowed is dropped here

    // Mutable borrow
    {
        let mut borrowed_mut = data.borrow_mut();
        borrowed_mut.push(4);
    }

    println!("After mutation: {:?}", data.borrow());
}
```

### Runtime Panics

If you violate borrow rules, RefCell panics at runtime instead of catching it at compile time.

```rust
use std::cell::RefCell;

fn main() {
    let data = RefCell::new(5);

    let borrow1 = data.borrow();
    // let borrow_mut = data.borrow_mut(); // PANIC at runtime!
    // Can't have mutable and immutable borrow at the same time
    println!("{}", borrow1);
}
```

### The Power Combo: Rc<RefCell<T>>

Rc gives you multiple owners. RefCell gives you interior mutability. Together, Rc<RefCell<T>> gives you shared mutable data.

```rust
use std::cell::RefCell;
use std::rc::Rc;

fn main() {
    let shared_list = Rc::new(RefCell::new(vec![1, 2, 3]));

    let owner1 = Rc::clone(&shared_list);
    let owner2 = Rc::clone(&shared_list);

    // owner1 mutates
    owner1.borrow_mut().push(4);

    // owner2 reads
    println!("From owner2: {:?}", owner2.borrow()); // [1, 2, 3, 4]

    // owner2 also mutates
    owner2.borrow_mut().push(5);

    println!("Final: {:?}", shared_list.borrow()); // [1, 2, 3, 4, 5]
}
```

This is roughly equivalent to Python's default behavior where any variable can read or modify shared data. But here you are explicit about it, and runtime borrow checking catches mistakes.

## Arc<T>: Thread-Safe Rc

Arc stands for Atomic Reference Counting. It works exactly like Rc but uses atomic operations so it is safe to share across threads. The cost is a small performance overhead.

```rust
use std::sync::Arc;
use std::thread;

fn main() {
    let data = Arc::new(vec![1, 2, 3]);

    let handles: Vec<_> = (0..3).map(|i| {
        let data = Arc::clone(&data);
        thread::spawn(move || {
            println!("Thread {}: {:?}", i, data);
        })
    }).collect();

    for handle in handles {
        handle.join().unwrap();
    }
}
```

We will cover Arc in depth in lesson 17.

## When to Use Which: Decision Guide

Ask yourself these questions in order:

**Do you need heap allocation for a single owner?** Use `Box<T>`.

**Do you need multiple owners of the same data?** Use `Rc<T>` (single-threaded) or `Arc<T>` (multi-threaded).

**Do you need to mutate data behind a shared reference?** Wrap in `RefCell<T>` (single-threaded) or `Mutex<T>` (multi-threaded).

**Common combinations:**
- `Box<T>` -- single owner, heap-allocated, immutable or mutable
- `Rc<T>` -- multiple owners, read-only
- `Rc<RefCell<T>>` -- multiple owners, mutable (single-threaded)
- `Arc<T>` -- multiple owners, read-only (thread-safe)
- `Arc<Mutex<T>>` -- multiple owners, mutable (thread-safe)

---

## Common Mistakes

**Mistake 1: Using Rc in multithreaded code**

```rust
use std::rc::Rc;
use std::thread;

fn main() {
    let data = Rc::new(5);
    // let handle = thread::spawn(move || {
    //     println!("{}", data);
    // });
    // ERROR: Rc<i32> cannot be sent between threads safely
}
```

Rc is not thread-safe. Use Arc instead.

**Mistake 2: RefCell panics at runtime**

```rust
use std::cell::RefCell;

fn main() {
    let data = RefCell::new(5);
    let r1 = data.borrow_mut();
    // let r2 = data.borrow_mut(); // PANIC: already mutably borrowed
    println!("{}", r1);
}
```

RefCell moves borrow checking to runtime. It still enforces the rules. Don't hold borrows longer than needed.

**Mistake 3: Unnecessary Box usage**

```rust
// Don't do this -- Box adds indirection for no benefit here
fn process(data: Box<Vec<i32>>) {
    println!("{:?}", data);
}

// Just pass the Vec directly
fn process_better(data: Vec<i32>) {
    println!("{:?}", data);
}
```

Only use Box when you have a reason: recursive types, trait objects, or very large stack data.

---

## Exercises

**Exercise 1:** Create a linked list using `Box`. Implement a method `to_vec()` that collects all values into a `Vec<i32>`. Test it with a list containing [1, 2, 3, 4, 5].

**Exercise 2:** Create a struct `CachedValue<T>` that stores a computation (closure) and caches the result. Use `RefCell<Option<T>>` for the cache so you can mutate it even through shared references. Implement a method `value(&self) -> T` that computes on first call and returns cached result on subsequent calls.

**Exercise 3:** Build a simple tree structure where nodes can have multiple children and multiple parents can share the same child node. Use `Rc<T>`. Print the reference count at each node to verify sharing works.

**Exercise 4:** Create a shared counter using `Rc<RefCell<i32>>`. Write three functions that each take a clone of the counter and increment it. Print the final value to verify all three increments happened.

**Exercise 5:** Explain in your own words why `Rc<RefCell<T>>` is the single-threaded equivalent of `Arc<Mutex<T>>`. What role does each wrapper play in the combination?
