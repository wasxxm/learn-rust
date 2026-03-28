# Lesson 12: Lifetimes

## What you'll learn
- Why lifetimes exist and what problem they solve
- Lifetime annotation syntax
- How to read and write function signatures with lifetimes
- The three elision rules that save you from annotating most of the time
- Lifetimes in structs
- The 'static lifetime

---

## Why Do Lifetimes Exist?

Coming from Python, you never think about how long a variable lives. The garbage collector tracks everything for you. If something is still being used, it stays alive. If not, it gets cleaned up eventually.

Rust has no garbage collector. It uses ownership and borrowing instead. But the compiler needs one more piece of information: how long are references valid?

A reference is just a pointer to some data. If that data gets dropped while you still hold the reference, you have a dangling pointer. That is a crash waiting to happen. Lifetimes are how the compiler checks that this never occurs.

Think of it this way. **The compiler needs to know how long references are valid so it can prevent dangling references.** In Python, the garbage collector handles this. In Rust, YOU give the compiler hints.

### Why Lifetimes Were Introduced

Other languages with manual memory management (C, C++) have dangling pointer bugs -- references to memory that has been freed. These cause crashes, security vulnerabilities, and data corruption. They are the number one source of CVEs in C/C++ codebases. Garbage-collected languages avoid this by keeping objects alive as long as any reference exists, but at the cost of runtime overhead and unpredictable pauses.

Lifetimes are Rust's way of preventing dangling references at compile time with zero runtime cost. The compiler checks that every reference is valid for as long as it is used. No garbage collector needed. No runtime checks. The cost is that sometimes you have to annotate your code to help the compiler understand the relationships. In practice, the elision rules (covered below) handle most cases automatically, and you only write lifetime annotations in more complex situations.

## The Library Loan Analogy

A lifetime is like a library loan period. When you borrow a book (reference), the library needs to know you'll return it before the library closes (the data goes out of scope). The lifetime annotation is you writing the due date on the slip.

If you try to keep the book after the library closes, the librarian (compiler) stops you at checkout.

## Every Reference Already Has a Lifetime

Here is the thing most people miss. Every reference in Rust already has a lifetime. You just don't see it most of the time because the compiler figures it out.

```rust
fn first_word(s: &str) -> &str {
    // The compiler already knows: the returned reference
    // lives as long as the input reference.
    let bytes = s.as_bytes();
    for (i, &item) in bytes.iter().enumerate() {
        if item == b' ' {
            return &s[0..i];
        }
    }
    &s[..]
}
```

This compiles fine. No lifetime annotations needed. The compiler infers them automatically using elision rules (covered below).

## When the Compiler Needs Help

The compiler gets confused when there are multiple references and it can't figure out which one the output relates to.

```rust
// This will NOT compile:
fn longest(x: &str, y: &str) -> &str {
    if x.len() > y.len() {
        x
    } else {
        y
    }
}
```

The error says: "expected named lifetime parameter." The compiler sees two input references and one output reference. The output could come from `x` or `y`. Which one's lifetime does the output follow? The compiler doesn't know, so it asks you to be explicit.

## Lifetime Annotation Syntax

Lifetime annotations start with a tick mark followed by a lowercase name. By convention, we start with `'a`.

```rust
&i32        // a reference
&'a i32     // a reference with an explicit lifetime 'a
&'a mut i32 // a mutable reference with an explicit lifetime 'a
```

**Key insight: annotations don't change how long things live.** They describe relationships between lifetimes. You are telling the compiler "these references are connected."

## Fixing the longest Function

```rust
fn longest<'a>(x: &'a str, y: &'a str) -> &'a str {
    if x.len() > y.len() {
        x
    } else {
        y
    }
}
```

Read this as: "the returned reference will be valid for as long as BOTH inputs are valid." The lifetime `'a` represents the overlap period where both `x` and `y` are valid.

## Step-by-Step Walkthrough

Let's trace through a concrete example.

```rust
fn main() {
    let string1 = String::from("long string");
    let result;
    {
        let string2 = String::from("xyz");
        result = longest(string1.as_str(), string2.as_str());
        println!("Longest: {}", result); // This works fine
    }
    // println!("Longest: {}", result); // ERROR if uncommented
    // string2 is dropped, so result might be dangling
}
```

The compiler sees that `string2` lives only inside the inner block. The lifetime `'a` is the overlap of both inputs. That overlap ends when `string2` is dropped. So `result` cannot be used after the inner block.

This is not the compiler being annoying. It is saving you from a use-after-free bug.

## Now It Works

```rust
fn main() {
    let string1 = String::from("long string");
    let result;
    {
        let string2 = String::from("xyz");
        result = longest(string1.as_str(), string2.as_str());
        println!("Longest: {}", result); // Fine - both strings alive
    }
}
```

Move the `println!` inside the block where both strings are alive and everything compiles.

## Lifetime Elision Rules

Rust has three rules it applies automatically so you don't have to annotate most functions. These are called "elision rules."

**Rule 1:** Each reference parameter gets its own lifetime.
`fn foo(x: &str, y: &str)` becomes `fn foo<'a, 'b>(x: &'a str, y: &'b str)`

**Rule 2:** If there's exactly one input lifetime, it's assigned to all output references.
`fn foo(x: &str) -> &str` becomes `fn foo<'a>(x: &'a str) -> &'a str`

**Rule 3:** If one of the parameters is `&self` or `&mut self`, its lifetime is assigned to all output references.
`fn foo(&self, x: &str) -> &str` -- the output gets self's lifetime.

If the compiler applies all three rules and still can't figure out the output lifetime, it asks you to annotate.

That is why `longest` needs annotations. Rule 1 gives each param a different lifetime. Rule 2 doesn't apply (two input lifetimes, not one). Rule 3 doesn't apply (no self). So the compiler is stuck.

## Lifetimes in Structs

If a struct holds a reference, it needs a lifetime parameter. This tells the compiler the struct can't outlive the data it references.

```rust
struct Excerpt<'a> {
    text: &'a str,
}

fn main() {
    let novel = String::from("Call me Ishmael. Some years ago...");
    let first_sentence = novel.split('.').next().unwrap();
    let excerpt = Excerpt { text: first_sentence };
    println!("Excerpt: {}", excerpt.text);
}
```

Think of it as: the `Excerpt` struct has a library book. The struct must return the book before the library (the `novel` String) closes. The `'a` annotation captures this relationship.

## The 'static Lifetime

The `'static` lifetime means the reference is valid for the entire duration of the program.

```rust
let s: &'static str = "I live forever";
```

All string literals are `&'static str` because they are baked into the binary at compile time. They exist from start to finish.

Use `'static` sparingly. It is a strong guarantee. Most references don't need to live that long.

## How to Think About Lifetimes

Don't fight them. When the compiler complains about lifetimes, it is telling you something is wrong with your data flow. The fix is usually one of:

1. Restructure your code so references don't outlive data
2. Clone the data instead of borrowing it
3. Use owned types (String instead of &str)
4. Add the correct lifetime annotations to describe the actual relationships

Beginners often try to slap `'static` on everything. That is like solving every scheduling conflict by making events last forever. It might compile, but it hides real design problems.

---

## Common Mistakes

**Mistake 1: Returning a reference to local data**

```rust
fn make_greeting(name: &str) -> &str {
    let greeting = format!("Hello, {}", name);
    &greeting // ERROR: greeting is dropped at end of function
}
```

The `greeting` String is created inside the function. It dies when the function returns. You can't return a reference to it. Fix: return an owned `String`.

```rust
fn make_greeting(name: &str) -> String {
    format!("Hello, {}", name)
}
```

**Mistake 2: Overusing 'static**

```rust
// Don't do this just to make the compiler happy:
fn bad_function(s: &'static str) -> &'static str {
    s
}
```

This forces callers to only pass string literals. Regular `String` values can't be passed. Use a normal lifetime instead.

**Mistake 3: Making lifetimes more complex than needed**

```rust
// Unnecessary - only x is used in the return value
fn first<'a, 'b>(x: &'a str, y: &'b str) -> &'a str {
    x
}

// Simpler - don't even need 'b since y isn't returned
fn first<'a>(x: &'a str, y: &str) -> &'a str {
    x
}
```

Only annotate lifetimes on references that actually relate to the output.

---

## Exercises

**Exercise 1:** Write a function `longest_with_announcement` that takes two string slices, a generic announcement parameter that implements Display, prints the announcement, and returns the longer string slice. You will need lifetime annotations.

**Exercise 2:** Create a struct `TextParser<'a>` that holds a `&'a str` field called `content`. Implement a method `first_word(&self) -> &str` that returns everything before the first space. Think about which elision rule lets you skip the lifetime annotation on the return type.

**Exercise 3:** This code won't compile. Fix it without cloning:
```rust
fn main() {
    let result;
    {
        let s1 = String::from("hello");
        let s2 = String::from("world");
        result = longest(s1.as_str(), s2.as_str());
    }
    println!("{}", result);
}
```

**Exercise 4:** Write a function that takes a string slice and returns either the input slice or a substring of it. Annotate the lifetimes correctly. Then call it from main and verify the borrow checker is happy.

**Exercise 5:** Explain in your own words why this function signature is impossible to implement safely:
```rust
fn impossible<'a>() -> &'a str
```
Where would the returned reference point to? Try writing it and see what the compiler says.
