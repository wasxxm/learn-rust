# Lesson 03: Ownership

## What you'll learn
- Why ownership exists (the problem it solves)
- The real-world bugs that made ownership necessary
- Stack vs heap and why it matters
- The three rules of ownership
- Move semantics and why Rust "takes" your values
- Clone and Copy -- two ways to keep your values
- How functions interact with ownership

This is the most important lesson in all of Rust. Everything else builds on this. Take your time.

---

## The Problem

Every program needs memory. The question is: who cleans it up?

**Python's approach:** A garbage collector runs in the background and frees memory when nothing references it anymore. Convenient but costs performance. You never think about it but you pay for it every time your program runs.

**C's approach:** You manually allocate and free memory. Maximum control but humans make mistakes. Use-after-free, double-free, memory leaks. Entire categories of security vulnerabilities come from this.

**Rust's approach:** A set of ownership rules enforced at compile time. No garbage collector. No manual free. The compiler looks at your code, verifies the rules, and inserts cleanup code automatically. If you break the rules, your code does not compile. You get the safety of garbage collection with the performance of manual management.

This is Rust's big innovation. The borrow checker is the compiler component that enforces these rules.

### Why This Was Invented

Before Rust, you had two camps: safe languages with garbage collectors (Python, Java, Go) and fast languages with manual memory (C, C++). Nobody had found a way to get both safety and performance without compromise.

Mozilla started Rust around 2010 specifically to solve this. They needed a language for building Firefox components that was as fast as C++ but would not produce the constant stream of memory-related security bugs that plagued browsers. The ownership model was the breakthrough. It shipped with Rust 1.0 in 2015 and has since influenced memory safety practices across the industry, including newer C++ guidelines (the C++ Core Guidelines) and language-level ownership features in Swift 5.9+.

The practical benefit is massive. Entire categories of bugs -- use-after-free, double-free, data races, buffer overflows -- are impossible in safe Rust. Not rare. Impossible. The compiler catches them before your code runs. This is why companies like AWS, Google, Microsoft, and Cloudflare are adopting Rust for security-critical systems.

---

## The Bugs That Made Ownership Necessary

The bugs listed above are not theoretical. Microsoft reported in 2019 that 70% of their security vulnerabilities were memory safety issues. Google found the same ratio in Chrome. These bugs have enabled nation-state hacking, exposed millions of private keys (Heartbleed), and cost the industry billions.

Ownership exists because garbage collectors do not solve everything (they still allow data races, add latency pauses, and cannot protect native extensions), and manual memory management fails at scale no matter how skilled the developers are (OpenSSL, the Linux kernel, and Chrome all still produce these bugs regularly).

[Lesson 03a: How Memory Really Works](03a-memory-and-safety.md) is a full deep dive into this topic. It covers how your computer's memory works at the hardware level, walks through each of the four critical memory bugs with memory diagrams showing exactly what goes wrong, shows how attackers exploit them with real CVE examples, and explains why neither garbage collectors nor manual management are sufficient. Read it before continuing -- understanding the fire makes the fireproofing rules in this lesson click.

---

## Stack vs Heap

Before we get to the ownership rules, you need to understand where data lives. This matters because ownership rules behave differently for stack data vs heap data.

**The stack** is like a stack of plates at a cafeteria. You put plates on top, you take plates off the top. Last in, first out. Very fast because you always know where to put the next item and where to find the latest one. But every plate must be the same size -- you need to know the size at compile time.

What lives on the stack: integers, floats, booleans, chars, fixed-size arrays, tuples of stack types. All the types we have seen so far.

**The heap** is like a warehouse. You go to the warehouse manager and say "I need space for this much stuff." The manager finds an empty spot, gives you a receipt (a pointer) with the address. Slower because the manager has to search for space. But the size can vary -- you can store items whose size you do not know until runtime.

What lives on the heap: Strings (growable), Vectors (growable lists), anything whose size can change.

```
STACK (fast, fixed-size)          HEAP (flexible, slower)
+-------------------+             +-------------------+
| x: i32 = 42      |             | "hello world"     | <-- actual data
| y: bool = true    |          +->+-------------------+
| s: String --------+----------+
|   ptr, len, cap   |   <-- String metadata on stack,
+-------------------+       actual text data on heap
```

A `String` in Rust stores three things on the stack: a pointer to the heap data, the length, and the capacity. The actual text content lives on the heap.

---

## The Three Rules of Ownership

Memorize these. Tattoo them on your arm if you have to.

**Rule 1:** Each value in Rust has exactly one owner (a variable).

**Rule 2:** There can only be one owner at a time.

**Rule 3:** When the owner goes out of scope, the value is dropped (memory freed).

Think of it like owning a physical object. A book can only be held by one person at a time. If Alice has the book, Bob does not. When Alice leaves the room (goes out of scope), the book is destroyed (dropped). No garbage collector needed -- the room handles cleanup.

```rust
fn main() {
    let s = String::from("hello"); // s is the owner of this String
    println!("{}", s);             // s is still the owner, we can use it
} // s goes out of scope here, String is dropped, memory freed
```

Coming from Python, you never think about this. In Python, the garbage collector handles cleanup whenever it gets around to it. In Rust, cleanup happens deterministically at the closing brace.

---

## Move Semantics

This is where Rust diverges from every language you have used before.

In Python:
```python
x = [1, 2, 3]
y = x          # both x and y point to the same list
x.append(4)
print(y)       # [1, 2, 3, 4] -- y sees the change
```

In Rust, assignment of heap data MOVES the value. The original variable becomes invalid.

Analogy: imagine you are holding a physical book. You hand it to your friend. You no longer have the book. If someone asks you to read from it, you cannot -- it is not in your hands anymore. That is a move.

```rust
fn main() {
    let s1 = String::from("hello");
    let s2 = s1; // s1's value MOVES to s2. s1 is now invalid.

    // println!("{}", s1); // ERROR: borrow of moved value: `s1`
    println!("{}", s2);    // fine, s2 owns the value
}
```

Here is what happens in memory:

```
BEFORE MOVE:
  s1 ---> [ptr | len: 5 | cap: 5] ---> "hello" (on heap)

AFTER s2 = s1:
  s1 ---> INVALID (cannot be used)
  s2 ---> [ptr | len: 5 | cap: 5] ---> "hello" (on heap)
```

Only the stack metadata (pointer, length, capacity) is copied. The heap data stays put. And s1 is marked as invalid so you cannot accidentally have two variables freeing the same memory.

Why does Rust do this? If both s1 and s2 pointed to the same heap data, which one would free it? If both try, you get a double-free bug. Rust prevents this by saying: only one owner. When you assign, ownership transfers.

---

## Clone -- explicit deep copy

What if you actually want both variables to have their own copy of the data? Use `clone()`.

Think of it like photocopying a document. The original stays with you, and you hand the photocopy to someone else. Now there are two independent copies.

```rust
fn main() {
    let s1 = String::from("hello");
    let s2 = s1.clone(); // deep copy -- both s1 and s2 are valid

    println!("s1 = {}", s1); // fine
    println!("s2 = {}", s2); // fine
}
```

After clone:

```
  s1 ---> [ptr | len: 5 | cap: 5] ---> "hello" (heap copy 1)
  s2 ---> [ptr | len: 5 | cap: 5] ---> "hello" (heap copy 2)
```

Two separate heap allocations. Changing one does not affect the other. But cloning is explicit and potentially expensive. Rust makes you type `.clone()` so you are aware you are duplicating data.

---

## The Copy Trait -- cheap stack copies

Not everything moves. Simple stack-only types are cheap to copy because they are just a few bytes. These types implement the `Copy` trait.

Think of copying a number. If I tell you "my number is 42," you now also know the number 42. I did not lose it. Numbers are so small that copying them is essentially free.

Types that implement Copy: all integers, all floats, booleans, characters, tuples containing only Copy types.

```rust
fn main() {
    let x = 5;
    let y = x; // copy, not move! x is still valid.

    println!("x = {}", x); // fine
    println!("y = {}", y); // fine
}
```

Why does `i32` copy but `String` moves? Because an `i32` is just 4 bytes on the stack. Copying it is trivial. A `String` has heap data that could be megabytes. Copying it silently would be a hidden performance trap.

Rust's philosophy: cheap operations happen automatically, expensive operations must be explicit.

---

## Ownership and Functions

Passing a value to a function follows the same rules. If the type moves, calling a function moves ownership to the function. The caller can no longer use the value.

Analogy: you hand your book to a friend (function). The friend now has it. When the friend is done (function returns), the book is destroyed unless the friend hands it back.

```rust
fn take_ownership(s: String) {
    println!("I got: {}", s);
} // s goes out of scope, String is dropped

fn make_copy(n: i32) {
    println!("I got: {}", n);
} // n goes out of scope, but i32 is Copy so nothing special happens

fn main() {
    let my_string = String::from("hello");
    take_ownership(my_string);
    // println!("{}", my_string); // ERROR: my_string was moved

    let my_number = 42;
    make_copy(my_number);
    println!("{}", my_number); // fine, i32 is Copy
}
```

After `take_ownership(my_string)`, the variable `my_string` is dead. The function owns it now, and when the function ends, it is dropped.

---

## Getting Ownership Back via Return Values

Functions can return values to give ownership back to the caller.

```rust
fn give_ownership() -> String {
    let s = String::from("yours now");
    s // return s, transferring ownership to the caller
}

fn take_and_give_back(s: String) -> String {
    println!("Borrowed briefly: {}", s);
    s // hand it back
}

fn main() {
    let s1 = give_ownership(); // s1 gets ownership
    println!("{}", s1);

    let s2 = String::from("hello");
    let s3 = take_and_give_back(s2); // s2 moves in, s3 gets it back
    // println!("{}", s2); // ERROR: s2 was moved
    println!("{}", s3); // fine
}
```

Ownership flow:

```
give_ownership() creates String --> returns it --> s1 owns it
s2 created --> moved into take_and_give_back --> returned --> s3 owns it
```

This pattern of passing ownership in and returning it back is tedious. That is why Rust has "borrowing" with references (`&`) -- but that is the next lesson. For now, understand the ownership transfers.

---

## Scope and Drop

When a variable goes out of scope (the closing `}` of its block), Rust automatically calls `drop` on it. This is deterministic -- you know exactly when cleanup happens.

```rust
fn main() {
    {
        let s = String::from("inner");
        println!("{}", s);
    } // s is dropped here, memory freed

    // println!("{}", s); // ERROR: s does not exist in this scope

    let outer = String::from("outer");
    println!("{}", outer);
} // outer is dropped here
```

Coming from Python: `del` kind of does this but it only decrements a reference count. The actual cleanup happens whenever the garbage collector runs. In Rust, cleanup happens right at the closing brace. Always.

---

## The Full Picture

Let's trace through a complete example:

```rust
fn main() {
    let s1 = String::from("hello");   // s1 owns "hello"
    let s2 = s1;                       // ownership moves to s2, s1 is dead

    let s3 = s2.clone();              // s3 gets a deep copy, s2 still valid

    let s4 = takes_and_returns(s3);   // s3 moves into function, s4 gets it back
    // s3 is dead, s4 is alive

    let n1 = 42;                       // n1 owns 42 (on stack, Copy type)
    let n2 = n1;                       // n2 gets a copy, n1 still valid

    println!("s2: {}", s2);           // valid
    println!("s4: {}", s4);           // valid
    println!("n1: {}", n1);           // valid
    println!("n2: {}", n2);           // valid
} // s4, s2, n2, n1 are all dropped (in reverse order)

fn takes_and_returns(s: String) -> String {
    s
}
```

---

## Common Mistakes

**Using a value after it has been moved.**

```rust
fn main() {
    let name = String::from("Alice");
    let greeting = format!("Hello, {}!", name); // name is NOT moved here
    let other = name; // name IS moved here
    println!("{}", name); // ERROR: name was moved
}
```

Note: `format!` borrows, it does not move. But direct assignment moves. Learning which operations move and which borrow takes practice.

**Confusing String and &str.** `String` is an owned, heap-allocated, growable string. `&str` is a string slice -- a reference to string data. `String` moves. `&str` copies (it is just a pointer and length). We will cover this fully in the next lesson.

```rust
fn main() {
    let owned = String::from("hello"); // String -- heap, moves
    let slice = "hello";               // &str -- stack ref, copies
}
```

**Thinking clone is always the answer.** When the borrow checker stops you, your first instinct will be to add `.clone()` everywhere. It works but it is wasteful. The right solution is usually borrowing with references. Clone is the band-aid, not the cure.

**Fighting the borrow checker.** Do not fight it. It is trying to help you. When the compiler says no, it means your code has a potential bug. Restructure your code instead of trying to trick the compiler.

---

## Exercises

**Exercise 1:** Predict whether each snippet compiles. Check your answers by running them.

```rust
// Snippet A
let a = String::from("hello");
let b = a;
println!("{}", a);
```

```rust
// Snippet B
let a = 5;
let b = a;
println!("{}", a);
```

```rust
// Snippet C
let a = String::from("hello");
let b = a.clone();
println!("{} {}", a, b);
```

**Exercise 2:** This function takes a String and prints it. After calling it, the caller can no longer use the String. Modify it so the caller can still use the String after the call (return ownership back).

```rust
fn print_string(s: String) {
    println!("{}", s);
}

fn main() {
    let my_string = String::from("keep me alive");
    print_string(my_string);
    // How can we still use my_string here?
}
```

**Exercise 3:** Write a function `longest_string` that takes two Strings, and returns the longer one. The other one should be dropped. Test it in main. Think about what happens to ownership of both strings.

**Exercise 4:** Trace through this code and write down, line by line, which variables are valid and which are dead. Then run it to confirm.

```rust
fn main() {
    let a = String::from("alpha");
    let b = String::from("beta");
    let c = a;
    let d = c.clone();
    let e = b;
    println!("{}", c);
    println!("{}", d);
    println!("{}", e);
}
```

Which variables can you NOT use at the end, and why?

**Exercise 5:** Why does this code fail? Fix it two different ways -- one using clone, one by restructuring the code to avoid the problem.

```rust
fn main() {
    let name = String::from("Rust");
    let greeting = make_greeting(name);
    println!("{} is great!", name);
    println!("{}", greeting);
}

fn make_greeting(name: String) -> String {
    format!("Hello, {}!", name)
}
```
