# Lesson 17: Strings Deep Dive

**What you'll learn:**
- Why Rust has multiple string types and when to use each one
- The difference between String and &str
- Why you can't index into a string with s[0]
- UTF-8 encoding and how it affects string operations
- Common string operations and conversions
- Other string types: OsString, CString, PathBuf, Cow

---

## Why Rust Strings Are Confusing

Python has one string type: `str`. It just works. You index it, slice it, iterate it. You never think about encoding.

Rust has at least six string types. This is not accidental complexity. Rust makes the tradeoffs explicit that Python hides from you. Every time you use a Python string, the runtime is making decisions about memory allocation, encoding, and ownership behind your back. Rust puts you in the driver's seat.

Let's start with the two you will use 99% of the time.

## String vs &str

**String** is an owned, growable, heap-allocated string. You own it. You can modify it. When it goes out of scope, the memory is freed.

**&str** (pronounced "string slice") is a borrowed reference to a sequence of UTF-8 bytes. You can read it but not modify it. It might point to a String on the heap, or to a string literal baked into your binary.

**Think of it this way.** `String` is like owning a whiteboard. You can write on it, erase things, make it bigger by taping on more whiteboard. `&str` is like a window into someone else's whiteboard. You can read what's written there, but you can't change it and you don't own it.

```rust
fn main() {
    // String - you own it, heap-allocated
    let mut owned = String::from("hello");
    owned.push_str(" world");  // You can modify it

    // &str - a borrowed view, could be a string literal
    let borrowed: &str = "hello world";  // Points into binary's read-only memory
    let slice: &str = &owned[0..5];      // Points into the String's heap data
}
```

## When to Use Which

Here is the simple rule.

**Function parameters:** use `&str`. It accepts both `String` and `&str` without copying.

```rust
// Good: accepts both String and &str
fn greet(name: &str) {
    println!("Hello, {}!", name);
}

fn main() {
    let owned = String::from("Alice");
    greet(&owned);      // &String coerces to &str automatically
    greet("Bob");       // &str works directly
}
```

**Struct fields that own data:** use `String`.

```rust
struct User {
    name: String,     // Owns the data. Lives as long as User lives.
    // name: &str,    // Borrowed. From where? For how long? Gets complicated.
}
```

**Coming from Python:** In Python you never think about this. Every string is owned and reference-counted behind the scenes. In Rust, you choose explicitly.

## UTF-8: Why s[0] Doesn't Work

Every Rust string is guaranteed valid UTF-8. This is great for correctness. It means you can safely pass strings across systems without mojibake. But it has consequences.

In UTF-8, characters can take 1 to 4 bytes:
- 'A' = 1 byte (0x41)
- 'n' with tilde = 2 bytes (0xC3 0xB1)
- Chinese character = 3 bytes
- Some emoji = 4 bytes

So what does `s[0]` mean? Byte 0? Character 0? If it's byte 0, you might get half a character. If it's character 0, it takes O(n) time because you have to scan from the start to count characters.

Rust refuses to guess. Instead of giving you a wrong or slow answer, it just says no.

```rust
fn main() {
    let hello = String::from("hello");
    // let h = hello[0];  // ERROR: String cannot be indexed by integer

    let russian = String::from("Здравствуйте");
    println!("Byte length: {}", russian.len());       // 24 bytes
    println!("Char count: {}", russian.chars().count()); // 12 characters
}
```

**Coming from Python:** Python 3 strings are sequences of Unicode code points. `s[0]` gives you the first character regardless of how many bytes it takes. Rust makes you choose: do you want bytes or characters?

## Three Ways to View a String

```rust
fn main() {
    let s = String::from("namaste"); // Devanagari: नमस्ते

    // As bytes
    for b in "नमस्ते".bytes() {
        print!("{} ", b);
    }
    // 224 164 168 224 164 174 224 164 ... (18 bytes)

    println!();

    // As Unicode scalar values (chars)
    for c in "नमस्ते".chars() {
        print!("{} ", c);
    }
    // न म स ् त े (6 chars)

    println!();

    // As grapheme clusters (what humans see as "characters")
    // Needs the `unicode-segmentation` crate
    // "नमस्ते" -> 4 visible clusters
}
```

## String Slicing

You can slice a string by byte range. But if your range lands in the middle of a multi-byte character, it panics at runtime.

```rust
fn main() {
    let hello = "Здравствуйте";  // Each Cyrillic letter is 2 bytes

    let s = &hello[0..4];  // First 4 bytes = first 2 characters
    println!("{}", s);      // "Зд"

    // let bad = &hello[0..1];  // PANIC! Byte 1 is the middle of 'З'
}
```

This is like cutting a photo in half through someone's face. The bytes don't form a valid character anymore. Rust panics rather than give you garbage.

## Common String Operations

```rust
fn main() {
    let mut s = String::from("hello");

    // Appending
    s.push(' ');              // Push a single char
    s.push_str("world");     // Push a string slice
    println!("{}", s);        // "hello world"

    // Concatenation with +
    let s1 = String::from("hello ");
    let s2 = String::from("world");
    let s3 = s1 + &s2;  // s1 is MOVED. s2 is borrowed.
    // println!("{}", s1);  // ERROR: s1 was moved
    println!("{}", s3);     // "hello world"

    // format! - never takes ownership, always creates a new String
    let first = String::from("hello");
    let second = String::from("world");
    let combined = format!("{} {}", first, second);
    // first and second are still valid!

    // Searching
    let text = "the quick brown fox";
    println!("{}", text.contains("quick"));     // true
    println!("{}", text.starts_with("the"));    // true
    println!("{}", text.ends_with("fox"));      // true

    // Replacing
    let new_text = text.replace("quick", "slow");
    println!("{}", new_text);  // "the slow brown fox"

    // Splitting
    let csv = "one,two,three";
    let parts: Vec<&str> = csv.split(',').collect();
    println!("{:?}", parts);  // ["one", "two", "three"]

    // Trimming whitespace
    let padded = "  hello  ";
    println!("'{}'", padded.trim());        // 'hello'
    println!("'{}'", padded.trim_start());  // 'hello  '
    println!("'{}'", padded.trim_end());    // '  hello'
}
```

## The + Operator Gotcha

The `+` operator calls `fn add(self, other: &str) -> String`. Notice `self` is not a reference. It takes ownership of the left side.

Think of it like taking the left whiteboard, writing on it, and giving it back as the result. The left whiteboard is consumed. The right side is just read.

```rust
fn main() {
    let a = String::from("hello");
    let b = String::from(" world");

    let c = a + &b;      // a is moved into c, b is borrowed
    // println!("{}", a); // ERROR: a was moved
    println!("{}", b);    // Fine, b was only borrowed
    println!("{}", c);    // "hello world"
}
```

If you want to keep all originals, use `format!` instead.

## Creating Strings: Three Ways, Same Result

```rust
fn main() {
    let s1 = String::from("hello");
    let s2 = "hello".to_string();
    let s3: String = "hello".into();

    // All three produce identical String values.
    // Use whichever reads best in context.
    // Convention: String::from() and .to_string() are most common.
}
```

## String Formatting

```rust
fn main() {
    let name = "Alice";
    let age = 30;

    // Basic formatting
    println!("Name: {}, Age: {}", name, age);

    // Named parameters
    println!("{name} is {age} years old");

    // Padding and alignment
    println!("{:<10}|", "left");     // "left      |"
    println!("{:>10}|", "right");    // "     right|"
    println!("{:^10}|", "center");   // "  center  |"

    // Numbers
    println!("{:05}", 42);           // "00042"
    println!("{:.2}", 3.14159);      // "3.14"
    println!("{:b}", 255);           // "11111111" (binary)
    println!("{:x}", 255);           // "ff" (hex)
    println!("{:#x}", 255);          // "0xff" (hex with prefix)

    // Debug formatting
    let v = vec![1, 2, 3];
    println!("{:?}", v);             // [1, 2, 3]
    println!("{:#?}", v);            // Pretty-printed
}
```

## Other String Types

You will run into these in specific contexts.

| Type | Use Case |
|---|---|
| `OsString` / `&OsStr` | File names and OS-level strings. Not guaranteed UTF-8. |
| `CString` / `&CStr` | Null-terminated strings for C interop. |
| `PathBuf` / `&Path` | File paths. Uses OsString internally. |
| `Cow<'a, str>` | Clone on write. Borrows when possible, clones when needed. |

```rust
use std::path::PathBuf;

fn main() {
    // PathBuf is to Path as String is to &str
    let mut path = PathBuf::from("/home");
    path.push("user");
    path.push("file.txt");
    println!("{}", path.display());  // /home/user/file.txt
}
```

`Cow<str>` is clever. It starts as a borrow. Only allocates a new String if you need to modify it.

```rust
use std::borrow::Cow;

fn maybe_modify(input: &str) -> Cow<str> {
    if input.contains("bad") {
        // Need to modify: allocates a new String
        Cow::Owned(input.replace("bad", "good"))
    } else {
        // No modification needed: just borrows
        Cow::Borrowed(input)
    }
}
```

## The &String vs &str Difference

A function that takes `&String` only accepts borrowed Strings. A function that takes `&str` accepts both `&String` (via automatic deref coercion) and `&str`. Always prefer `&str` in function signatures.

```rust
fn only_string(s: &String) { }  // Unnecessarily restrictive
fn any_str(s: &str) { }         // Flexible. Prefer this.

fn main() {
    let owned = String::from("hello");
    let literal = "hello";

    any_str(&owned);    // Works: &String -> &str via deref
    any_str(literal);   // Works: &str directly
    only_string(&owned); // Works
    // only_string(literal); // ERROR: expected &String, got &str
}
```

---

## Common Mistakes

**1. Trying to index a string**
```rust
let s = String::from("hello");
// let c = s[0];  // ERROR
let c = s.chars().nth(0);  // Some('h') -- but O(n) for large strings
```

**2. Panicking on UTF-8 boundaries**
```rust
let emoji = "Hello 🌍";
// let bad = &emoji[0..7]; // PANIC: byte 7 is in the middle of the emoji
let safe = &emoji[0..6];   // "Hello " -- only slice at known boundaries
```

**3. Allocating strings unnecessarily**
```rust
// Wasteful: creates a new String just to pass to a function that wants &str
fn greet(name: &str) { println!("Hi {}", name); }
let name = "Alice";
greet(&name.to_string());  // Unnecessary allocation
greet(name);               // Just pass the &str directly
```

**4. Confusing len() with character count**
```rust
let s = "cafe\u{0301}";  // "cafe" + combining accent = "cafe" with accent
println!("len: {}", s.len());           // 6 bytes
println!("chars: {}", s.chars().count()); // 5 Unicode scalars
// Visually it looks like 4 "characters" to a human
```

---

## Exercises

**Exercise 1:** Write a function `fn word_count(text: &str) -> HashMap<String, usize>` that counts how many times each word appears in the text. Convert words to lowercase first. Test it with "the cat sat on the mat the cat".

**Exercise 2:** Write a function `fn truncate_safe(s: &str, max_bytes: usize) -> &str` that truncates a string to at most `max_bytes` bytes without cutting a UTF-8 character in half. Test it with both ASCII and multi-byte strings.

**Exercise 3:** Write a function `fn is_palindrome(s: &str) -> bool` that checks if a string is a palindrome. Ignore case and non-alphanumeric characters. "A man, a plan, a canal: Panama" should return true.

**Exercise 4:** Write a function `fn csv_to_records(csv: &str) -> Vec<Vec<String>>` that parses a CSV string (newline-separated rows, comma-separated columns) into a vector of records. Handle the case where fields might have leading/trailing whitespace.

**Exercise 5:** Write a function that takes a `&str` and returns a `Cow<str>`. If the string contains any uppercase letters, return a new lowercase version (Owned). If it's already all lowercase, return the original borrow (Borrowed). Verify that no allocation happens for already-lowercase strings.
