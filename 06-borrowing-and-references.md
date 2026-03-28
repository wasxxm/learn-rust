# Lesson 06: Borrowing and References

## What you'll learn
- Why ownership alone is too strict and how borrowing fixes it
- Immutable references (&T) and mutable references (&mut T)
- The one big rule of borrowing
- What the borrow checker is and how to work with it
- Slices: references to portions of data
- String slices (&str) vs String

---

## The Problem: Ownership Is Too Strict

In Lesson 05 you learned that passing a value to a function moves it. The caller loses access. That works but it is annoying.

```rust
fn print_length(s: String) {
    println!("Length: {}", s.len());
}

fn main() {
    let name = String::from("Waseem");
    print_length(name);
    // println!("{}", name); // ERROR: name was moved into print_length
}
```

You just wanted to check the length. Now the string is gone. You could return it back, but that is clumsy. There is a better way.

## Borrowing: The Key Insight

**Analogy:** Ownership means giving someone your car. Borrowing means lending them your car keys. They can drive it around, but the car is still yours. When they are done, you get the keys back and the car is right where it should be.

In Rust, you borrow a value by creating a **reference** to it. The original owner keeps ownership.

```rust
fn print_length(s: &String) {  // s is a reference to a String
    println!("Length: {}", s.len());
}

fn main() {
    let name = String::from("Waseem");
    print_length(&name);       // lend the value, don't give it away
    println!("{}", name);      // still works! name was only borrowed
}
```

The `&` means "I'm borrowing this, not taking it."

**Coming from Python:** In Python every variable is a reference already, so you never think about this. In Rust you must be explicit about when you are borrowing vs when you are transferring ownership.

---

## Immutable References (&T) - Look But Don't Touch

By default, a reference is immutable. You can read the value but you cannot change it.

**Analogy:** Imagine a museum painting. Many visitors can look at it at the same time. Nobody is allowed to touch it. That is an immutable reference.

```rust
fn main() {
    let s = String::from("hello");
    let r1 = &s;
    let r2 = &s;
    println!("{} and {}", r1, r2); // fine: multiple immutable refs
}
```

You can have as many immutable references as you want. Many readers, no writers.

```rust
fn main() {
    let s = String::from("hello");
    let r = &s;
    // r.push_str(" world"); // ERROR: cannot mutate through an immutable reference
    println!("{}", r);
}
```

---

## Mutable References (&mut T) - Now You Can Modify

Sometimes the borrower needs to change the value. Use `&mut` for that.

```rust
fn add_greeting(s: &mut String) {
    s.push_str(", welcome!");
}

fn main() {
    let mut name = String::from("Alice");  // must be mut
    add_greeting(&mut name);               // lend as mutable
    println!("{}", name);                  // "Alice, welcome!"
}
```

Notice two things. The variable must be declared `mut`. And the reference must be `&mut`. Both are required.

---

## THE Rule of Borrowing

This is the single most important rule in Rust borrowing:

> At any given time, you can have EITHER one mutable reference OR any number of immutable references. Never both at the same time.

**Analogy:** Think of a whiteboard in a meeting room. Everyone can read the whiteboard at the same time and that is fine. But if someone is writing on it, nobody else should be reading or writing. If you read while someone writes, you might see half-finished garbage. If two people write at once, the board becomes chaos.

Rust enforces this at compile time.

```rust
fn main() {
    let mut s = String::from("hello");

    let r1 = &s;     // ok: immutable borrow
    let r2 = &s;     // ok: another immutable borrow
    println!("{} {}", r1, r2);
    // r1 and r2 are no longer used after this point

    let r3 = &mut s; // ok: mutable borrow (no immutable refs active)
    r3.push_str(" world");
    println!("{}", r3);
}
```

But this fails:

```rust
fn main() {
    let mut s = String::from("hello");

    let r1 = &s;         // immutable borrow
    let r2 = &mut s;     // ERROR: cannot borrow as mutable while immutable ref exists
    println!("{}", r1);  // r1 is still in use here
}
```

The compiler tracks when each reference is last used. This is called **Non-Lexical Lifetimes (NLL)**. A reference is considered "alive" from where it is created until the last place it is used, not until the end of the scope.

---

## Dangling References - Rust Prevents Them

A dangling reference points to memory that has been freed. In C/C++ this causes crashes or security bugs. Rust prevents it at compile time.

```rust
fn dangle() -> &String {  // ERROR: returns a reference to nothing
    let s = String::from("hello");
    &s  // s is dropped when this function ends. &s would point to freed memory.
}
```

The compiler says no. The fix is to return the owned value instead:

```rust
fn no_dangle() -> String {
    let s = String::from("hello");
    s  // move ownership out. no dangling reference.
}
```

**Coming from Python:** Python's garbage collector keeps objects alive as long as any reference exists. Rust does not have a GC. Instead the compiler checks at compile time that no reference outlives its data.

---

## The Borrow Checker: Your Strict But Fair Friend

The borrow checker is the part of the Rust compiler that enforces all these rules. It checks every reference to make sure:

1. The data it points to is still alive (no dangling refs)
2. The mutability rules are respected (one writer OR many readers)
3. No data races are possible

It feels annoying at first. You will fight it. That is normal. Over time you learn to design your code so the borrow checker is happy from the start. Think of it as a code reviewer who catches bugs before they happen.

**Tip:** When the borrow checker complains, do not just add `.clone()` everywhere. Stop and think about who should own the data and who should borrow it.

---

## Slices: References to Portions of Data

**Analogy:** A slice is like pointing at a section of a bookshelf. You are not copying the books. You are just saying "I mean THESE books, from here to here." The bookshelf still owns the books. You are just referencing a range.

A slice is a reference to a contiguous sequence of elements in a collection.

### String Slices (&str)

```rust
fn main() {
    let s = String::from("hello world");

    let hello = &s[0..5];   // "hello"
    let world = &s[6..11];  // "world"

    println!("{} {}", hello, world);
}
```

Range syntax works like Python slicing but with `..` instead of `:`. You can also do:

```rust
let s = String::from("hello world");

let hello = &s[..5];    // from start: same as &s[0..5]
let world = &s[6..];    // to end: same as &s[6..11]
let whole = &s[..];     // the whole thing
```

The type of a string slice is `&str`. This is different from `String`.

### String vs &str - First Look

| Type | What it is | Owns the data? | Mutable? |
|------|-----------|---------------|----------|
| `String` | Heap-allocated, growable string | Yes | Yes |
| `&str` | Reference to a string (or part of one) | No | No |

```rust
fn first_word(s: &str) -> &str {
    let bytes = s.as_bytes();
    for (i, &byte) in bytes.iter().enumerate() {
        if byte == b' ' {
            return &s[..i];
        }
    }
    &s[..]
}

fn main() {
    let s = String::from("hello world");
    let word = first_word(&s);  // String auto-converts to &str
    println!("First word: {}", word);

    // Also works with string literals (which are already &str)
    let word2 = first_word("goodbye moon");
    println!("First word: {}", word2);
}
```

**Tip:** When writing functions that read strings, use `&str` as the parameter type. It accepts both `String` (via auto-deref) and `&str`. This makes your function more flexible.

### Array/Vector Slices (&[T])

Slices work on arrays and vectors too.

```rust
fn sum(numbers: &[i32]) -> i32 {
    let mut total = 0;
    for n in numbers {
        total += n;
    }
    total
}

fn main() {
    let arr = [1, 2, 3, 4, 5];
    let vec = vec![10, 20, 30];

    println!("{}", sum(&arr));        // pass entire array as slice
    println!("{}", sum(&arr[1..3]));  // pass slice of array: [2, 3]
    println!("{}", sum(&vec));        // pass entire vector as slice
}
```

---

## Common Borrow Checker Errors and Fixes

### Error 1: Modifying while borrowing

```rust
fn main() {
    let mut v = vec![1, 2, 3];
    let first = &v[0];     // immutable borrow
    v.push(4);             // ERROR: mutable borrow (push needs &mut self)
    println!("{}", first); // immutable borrow still in use
}
```

**Why:** `push` might reallocate the vector's memory. Then `first` would point to freed memory. Rust prevents this.

**Fix:** Use `first` before modifying the vector.

```rust
fn main() {
    let mut v = vec![1, 2, 3];
    let first = &v[0];
    println!("{}", first); // use it now
    v.push(4);             // ok: no active immutable borrows
}
```

### Error 2: Returning a reference to a local variable

```rust
fn make_greeting() -> &str {
    let s = String::from("hello");
    &s  // ERROR: s is dropped at end of function
}
```

**Fix:** Return an owned String instead, or return a `&'static str` if the string is a constant.

```rust
fn make_greeting() -> String {
    String::from("hello")  // transfer ownership to caller
}
```

### Error 3: Multiple mutable borrows

```rust
fn main() {
    let mut s = String::from("hello");
    let r1 = &mut s;
    let r2 = &mut s;  // ERROR: second mutable borrow
    println!("{} {}", r1, r2);
}
```

**Fix:** Use one mutable reference at a time.

```rust
fn main() {
    let mut s = String::from("hello");
    {
        let r1 = &mut s;
        r1.push_str(" world");
    }  // r1 goes out of scope
    let r2 = &mut s;  // ok now
    r2.push_str("!");
    println!("{}", s);
}
```

---

## Exercises

**Exercise 1:** Write a function `first_half(s: &str) -> &str` that returns the first half of a string slice (by byte length). Test it with a few ASCII strings. (Note: this exercise foreshadows Lesson 14 on lifetimes. If the compiler asks for a lifetime annotation, try adding `'a` -- but it is okay if you cannot solve it fully yet. The goal is to see the compiler error and know it exists.)

**Exercise 2:** Write a function `count_words(s: &str) -> usize` that counts the number of words in a string (split by spaces). Do not take ownership of the string.

**Exercise 3:** Create a vector of integers. Write a function that takes a `&[i32]` slice and returns the sum and average as a tuple `(i32, f64)`. Call it with the full vector and with a sub-slice.

**Exercise 4:** Start with this broken code. Fix all the borrow checker errors without changing what the code does:

```rust
fn main() {
    let mut data = vec![1, 2, 3, 4, 5];
    let slice = &data[..];
    data.push(6);
    println!("slice: {:?}", slice);
    let r = &mut data;
    let r2 = &data;
    r.push(7);
    println!("{:?}", r2);
}
```

**Exercise 5:** Write a function `trim_first_last(s: &str) -> &str` that returns the string without its first and last characters. Use slicing. Handle the edge case where the string has fewer than 2 characters.
