# Lesson 10: Collections - Vec, String, and HashMap

## What you'll learn
- How to use Vec, String, and HashMap -- the three collections you'll reach for constantly
- Why String is weird and why you can't index into it
- How ownership interacts with collections
- Common patterns for building and transforming collections

---

## Vec<T> -- Your Go-To Dynamic Array

Coming from Python, you're used to lists. Rust's `Vec<T>` is the closest equivalent, but with a key difference: every element must be the same type.

**Analogy: A Vec is like a stretchy bag. You keep putting things in, it grows to fit. But there's a rule on the bag -- "tennis balls only" or "books only." You can't mix types inside.**

### Creating a Vec

```rust
// Using the vec! macro (most common)
let numbers = vec![1, 2, 3, 4, 5];

// Empty vec -- you must tell Rust the type
let mut names: Vec<String> = Vec::new();

// Rust can also infer the type from what you push
let mut scores = Vec::new();
scores.push(95); // Now Rust knows it's Vec<i32>
```

Coming from Python: `vec![1, 2, 3]` is like `[1, 2, 3]`, and `Vec::new()` is like `[]`.

### Accessing Elements

There are two ways to get an element, and the difference matters.

```rust
let colors = vec!["red", "green", "blue"];

// Indexing -- panics if out of bounds
let first = &colors[0]; // "red"
// let oops = &colors[10]; // PANIC! Program crashes.

// .get() -- returns Option, never panics
let maybe = colors.get(10); // None
let safe = colors.get(0);   // Some("red")

match colors.get(5) {
    Some(color) => println!("Found: {}", color),
    None => println!("No color at that index"),
}
```

Rule of thumb: use `.get()` when the index comes from user input or any uncertain source. Use `[i]` when you're absolutely sure the index is valid.

### Iterating

```rust
let nums = vec![10, 20, 30];

// Immutable iteration
for n in &nums {
    println!("{}", n);
}

// Mutable iteration -- modify in place
let mut nums = vec![10, 20, 30];
for n in &mut nums {
    *n += 1; // Dereference to modify
}
// nums is now [11, 21, 31]

// Consuming iteration -- Vec is gone after this
let nums = vec![10, 20, 30];
for n in nums {
    println!("{}", n);
}
// Can't use nums here -- it was moved into the loop
```

### Useful Vec Methods

```rust
let mut v = vec![3, 1, 4, 1, 5];

v.push(9);          // Add to end
v.pop();             // Remove from end, returns Option<T>
v.len();             // Number of elements
v.is_empty();        // True if empty
v.contains(&4);      // True if 4 is in there
v.sort();            // Sort in place
v.dedup();           // Remove consecutive duplicates (sort first!)
v.retain(|&x| x > 2); // Keep only elements matching a condition
```

### Important: Vec Owns Its Elements

When a Vec is dropped, everything inside it is dropped too. This is like Python's garbage collection but deterministic -- you know exactly when cleanup happens.

```rust
{
    let names = vec![String::from("Alice"), String::from("Bob")];
    // names owns both Strings
} // names is dropped here, and both Strings are freed
```

---

## String -- The Confusing One

This is where most newcomers struggle. Rust has two main string types and they serve different purposes.

**Analogy: `String` is like a stretchy notepad you own. You can write on it, erase, and append freely. `&str` is like reading someone else's notepad through a glass window. You can see the text but you can't change it.**

### String vs &str

| | `String` | `&str` |
|---|---|---|
| Ownership | Owned, heap-allocated | Borrowed reference |
| Mutable | Yes (if declared `mut`) | No |
| Growable | Yes | No |
| Python analogy | A regular `str` variable | A read-only view of a string |
| When to use | Need to own or modify text | Reading text, function params |

```rust
// String -- you own it
let mut owned = String::from("hello");
owned.push_str(" world");

// &str -- a reference, usually a string literal
let borrowed: &str = "hello world";

// Converting between them
let s: String = "hello".to_string();    // &str -> String
let s: String = String::from("hello");  // &str -> String
let r: &str = &s;                       // String -> &str (auto via deref)
let r: &str = s.as_str();               // String -> &str (explicit)
```

**Rule of thumb for function parameters**: accept `&str` when you just need to read. Accept `String` when you need to take ownership.

```rust
// Good -- accepts both String and &str
fn greet(name: &str) {
    println!("Hello, {}!", name);
}

greet("Alice");                    // &str works
greet(&String::from("Bob"));      // String works too (auto-deref)
```

### Why You Can't Index Into a String

This surprises everyone coming from Python where `s[0]` just works.

```rust
let s = String::from("hello");
// let h = s[0]; // ERROR! Rust won't let you do this.
```

Why? Because Rust strings are UTF-8 encoded. Each character might be 1 to 4 bytes. If you write `s[0]`, do you mean byte 0 or character 0? For ASCII they're the same, but for text like "cafe" with an accent or Chinese characters, they're different.

```rust
let hello = String::from("Здравствуйте"); // Russian
println!("{}", hello.len()); // 24 bytes! Not 12 characters.
```

Indexing by byte could land you in the middle of a multi-byte character. Rust refuses to let that happen.

**What to do instead:**

```rust
let s = String::from("hello");

// Get a specific character (O(n) -- has to walk through)
let third: Option<char> = s.chars().nth(2); // Some('l')

// Iterate over characters
for c in s.chars() {
    println!("{}", c);
}

// Slice by byte range (panics if you slice mid-character)
let slice = &s[0..3]; // "hel" -- safe for ASCII
```

### String Operations

```rust
let mut s = String::from("hello");

// Appending
s.push(' ');              // Push a single char
s.push_str("world");     // Push a string slice

// Concatenation with + (takes ownership of left side!)
let s1 = String::from("hello ");
let s2 = String::from("world");
let s3 = s1 + &s2; // s1 is MOVED, can't use s1 anymore

// format! macro -- doesn't take ownership, usually the best choice
let s1 = String::from("hello");
let s2 = String::from("world");
let s3 = format!("{} {}", s1, s2); // s1 and s2 still usable
```

---

## HashMap<K, V> -- Rust's Dictionary

Coming from Python, this is your `dict`. The main difference: you declare the key and value types up front.

**Analogy: Like a phone book where every name (key) maps to exactly one number (value). But unlike a real phone book, you decide up front what types the names and numbers are.**

### Creating and Using

```rust
use std::collections::HashMap; // Must import!

let mut scores: HashMap<String, i32> = HashMap::new();
scores.insert(String::from("Alice"), 95);
scores.insert(String::from("Bob"), 87);

// Access with .get() -- returns Option<&V>
match scores.get("Alice") {
    Some(score) => println!("Alice scored {}", score),
    None => println!("Alice not found"),
}

// Iterate
for (name, score) in &scores {
    println!("{}: {}", name, score);
}
```

### The Entry API -- Conditional Insert/Update

This is one of Rust's nicest features. No more "check if key exists, then insert."

```rust
use std::collections::HashMap;

let mut word_count: HashMap<String, i32> = HashMap::new();
let text = "hello world hello rust hello";

for word in text.split_whitespace() {
    // or_insert: if key missing, insert 0, then return mutable ref
    let count = word_count.entry(word.to_string()).or_insert(0);
    *count += 1;
}
// {"hello": 3, "world": 1, "rust": 1}
```

Coming from Python, this replaces the `dict.setdefault()` or `collections.defaultdict` pattern.

### Building from Iterators

```rust
use std::collections::HashMap;

let names = vec!["Alice", "Bob", "Charlie"];
let scores = vec![95, 87, 92];

let score_map: HashMap<_, _> = names.into_iter()
    .zip(scores.into_iter())
    .collect();
```

---

## Ownership and Collections

When you put a value into a collection, the collection owns it.

```rust
let mut names = Vec::new();
let name = String::from("Alice");
names.push(name);
// println!("{}", name); // ERROR! name was moved into the Vec
```

Types that implement `Copy` (like i32, f64, bool) are copied into the collection. The original stays valid. Types like String are moved.

```rust
let mut nums = Vec::new();
let x = 42;
nums.push(x);
println!("{}", x); // Fine! i32 is Copy.
```

### Collecting Iterators

One of the most common patterns in Rust -- transform data and collect into a new collection.

```rust
let numbers = vec![1, 2, 3, 4, 5];

// Square each number, collect into a new Vec
let squared: Vec<i32> = numbers.iter().map(|&n| n * n).collect();
// [1, 4, 9, 16, 25]

// Filter and collect
let evens: Vec<&i32> = numbers.iter().filter(|&&n| n % 2 == 0).collect();
// [2, 4]

// Collect into a String
let words = vec!["hello", "world"];
let sentence: String = words.join(" "); // "hello world"
```

---

## Common Mistakes

### 1. Trying to index a String

```rust
let s = String::from("hello");
// let c = s[0]; // Won't compile
let c = s.chars().nth(0); // Use this instead
```

### 2. Forgetting to import HashMap

```rust
// This won't work without the import
// let mut map = HashMap::new();

use std::collections::HashMap; // Add this at the top
let mut map = HashMap::new();
```

### 3. Borrowing from a Vec while mutating it

```rust
let mut v = vec![1, 2, 3];
let first = &v[0]; // Immutable borrow
// v.push(4); // ERROR! Can't mutate while borrowed
// println!("{}", first);
```

Why? Pushing might reallocate the Vec's memory, making your reference point to freed memory. Rust prevents this.

### 4. Using + for String concatenation wrong

```rust
let s1 = String::from("hello");
let s2 = String::from(" world");
// let s3 = s1 + s2; // ERROR! Right side must be &str
let s3 = s1 + &s2;   // OK. But s1 is moved!
```

Use `format!()` if you want to keep both strings alive.

---

## Exercises

**Exercise 1: Word Frequency Counter**
Write a function that takes a `&str` of text and returns a `HashMap<String, usize>` counting how many times each word appears. Test it with "the cat sat on the mat the cat".

**Exercise 2: Remove Duplicates**
Write a function that takes a `Vec<i32>` and returns a new `Vec<i32>` with duplicates removed, preserving the original order. Hint: a HashSet can help.

**Exercise 3: Grouping**
Given a `Vec<(&str, i32)>` of (student_name, score) pairs, build a `HashMap<String, Vec<i32>>` that maps each student to all their scores. Example input: `vec![("Alice", 90), ("Bob", 80), ("Alice", 95)]`.

**Exercise 4: String Reversal**
Write a function that reverses a string by characters (not bytes). "hello" becomes "olleh". Handle Unicode correctly -- "cafe\u{0301}" should reverse properly too.

**Exercise 5: Median and Mode**
Given a `Vec<i32>`, find the median (middle value when sorted) and mode (most frequent value). Return them as a tuple. Use a HashMap for the mode calculation.
