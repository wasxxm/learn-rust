# Lesson 18: Unsafe Rust

**What you'll learn:**
- What unsafe actually means (and what it does NOT mean)
- The 5 specific superpowers unsafe unlocks
- Raw pointers and how they differ from references
- Calling C code from Rust with FFI
- When unsafe is appropriate and how to minimize its scope
- Writing safe abstractions over unsafe code

---

## What Does Unsafe Mean?

Unsafe does not mean "this code is dangerous" or "this code is buggy." It means the programmer is telling the compiler: "I have verified this is safe. Trust me on this part."

Safe Rust is like driving with guardrails on every road. You literally cannot drive off a cliff. The compiler will not let you. Unsafe Rust is like a construction zone where guardrails are temporarily removed. The road is still there. The rules of physics still apply. But if you veer off the edge, nothing will stop you.

Sometimes you need to go where guardrails can't be built. You need to talk to C libraries. You need to build a data structure the compiler can't reason about. You need that last 5% of performance. That's what unsafe is for.

## What Unsafe Does NOT Do

This is important. Unsafe does not turn off the borrow checker. It does not disable type checking. It does not let you ignore lifetimes. All the normal rules still apply inside an `unsafe` block. Unsafe only unlocks five specific abilities. Everything else stays exactly the same.

## The 5 Unsafe Superpowers

1. Dereference raw pointers
2. Call unsafe functions or methods
3. Access or modify mutable static variables
4. Implement unsafe traits
5. Access fields of unions

That's it. Five things. Let's go through each one.

---

## Superpower 1: Raw Pointers

References in safe Rust (`&T` and `&mut T`) are always valid, always aligned, always point to live data. Raw pointers (`*const T` and `*mut T`) make no such promises. They are like C pointers. They can be null. They can point to freed memory. You can have multiple mutable raw pointers to the same data.

**Think of it this way.** A Rust reference is like a supervised visit. A guard (the borrow checker) makes sure everything is safe. A raw pointer is like being handed a street address on a napkin. The building might still be there. It might have been demolished. You won't know until you walk up and look.

Creating raw pointers is safe. Dereferencing them (following the address) is unsafe.

```rust
fn main() {
    let mut x = 42;

    // Creating raw pointers: totally safe
    let r1 = &x as *const i32;
    let r2 = &mut x as *mut i32;

    // Dereferencing: unsafe
    unsafe {
        println!("r1 = {}", *r1);  // 42
        *r2 = 100;
        println!("r2 = {}", *r2);  // 100
    }
}
```

You can even create a raw pointer to an arbitrary memory address. This is wildly unsafe to dereference, but creating it is fine.

```rust
fn main() {
    let address = 0x012345usize;
    let _r = address as *const i32;  // Fine to create
    // unsafe { println!("{}", *_r); }  // Almost certainly a segfault
}
```

**When are raw pointers useful?** Interfacing with C code. Building custom data structures like linked lists where the borrow checker can't track the relationships. Performance-critical code where you've proven (on paper) that your access patterns are safe.

## Superpower 2: Calling Unsafe Functions

Some functions are marked `unsafe` because they have preconditions the compiler can't verify. The caller is responsible for upholding those preconditions.

```rust
unsafe fn dangerous() {
    println!("I require the caller to guarantee certain things");
}

fn main() {
    // dangerous();  // ERROR: requires unsafe block
    unsafe {
        dangerous();
    }
}
```

A real-world example from the standard library:

```rust
fn main() {
    let v = vec![1, 2, 3, 4, 5];

    // Safe version: checks bounds at runtime
    let third = v.get(2);  // Returns Option<&i32>

    // Unsafe version: no bounds check. YOU guarantee the index is valid.
    unsafe {
        let third = v.get_unchecked(2);
        println!("{}", third);  // 3
    }

    // If you called v.get_unchecked(100), you'd read garbage memory.
    // No panic. No error. Just wrong data or a crash.
}
```

## Superpower 3: Mutable Static Variables

Static variables in Rust are like global variables. Reading an immutable static is safe. But accessing a mutable static is unsafe because any code anywhere can modify it, creating potential data races.

```rust
static mut COUNTER: u32 = 0;

fn increment() {
    unsafe {
        COUNTER += 1;
    }
}

fn main() {
    increment();
    increment();
    increment();
    unsafe {
        println!("COUNTER = {}", COUNTER);  // 3
    }
}
```

This is unsafe because if two threads call `increment()` at the same time, you get a data race. The compiler can't prove that won't happen, so it makes you acknowledge the risk.

**In practice:** prefer `AtomicU32` or `Mutex<u32>` over mutable statics. They are safe and handle concurrency correctly. Note: as of Rust edition 2024, `static mut` generates a compiler error. Use `std::sync::Mutex`, `AtomicU32`, or `std::sync::OnceLock` instead. The example above works on edition 2021 and is shown to explain the concept.

## Superpower 4: Unsafe Traits

Some traits are marked unsafe because implementing them wrong can cause undefined behavior. The two most important ones are `Send` and `Sync`.

- `Send`: this type can be moved to another thread.
- `Sync`: this type can be shared between threads via references.

Most types implement these automatically. But if you build a type with raw pointers, the compiler won't auto-implement them. You might need to add them manually, and that's unsafe because you're promising your type is actually thread-safe.

```rust
struct MyBox(*mut u8);

// "I promise MyBox is safe to send between threads"
unsafe impl Send for MyBox {}

// "I promise MyBox is safe to share between threads"
unsafe impl Sync for MyBox {}
```

Getting this wrong causes data races. That's why the trait is unsafe.

## Superpower 5: Accessing Union Fields

Unions are like enums but without a tag. Rust doesn't know which variant is currently active. Reading the wrong field gives you garbage data.

```rust
union IntOrFloat {
    i: u32,
    f: f32,
}

fn main() {
    let u = IntOrFloat { i: 42 };

    // Reading a union field is unsafe because Rust doesn't know
    // which field was last written
    unsafe {
        println!("As int: {}", u.i);    // 42
        println!("As float: {}", u.f);  // Some garbage float interpretation
    }
}
```

Unions are mostly used for C interop. You rarely need them in pure Rust code.

---

## Extern Functions and FFI

FFI (Foreign Function Interface) lets Rust call C code and vice versa.

**Calling C from Rust:**

```rust
extern "C" {
    fn abs(input: i32) -> i32;
    fn sqrt(input: f64) -> f64;
}

fn main() {
    unsafe {
        println!("abs(-5) = {}", abs(-5));        // 5
        println!("sqrt(9.0) = {}", sqrt(9.0));    // 3
    }
}
```

All `extern` function calls are unsafe. Rust can't verify that the C function does what it claims.

**Exposing Rust to C:**

```rust
#[no_mangle]
pub extern "C" fn call_from_c(x: i32) -> i32 {
    x * 2
}
```

`#[no_mangle]` prevents Rust from renaming the function. `extern "C"` uses the C calling convention.

## When to Use Unsafe

Good reasons:
- **FFI:** Calling C libraries (OpenSSL, SQLite, system APIs)
- **Performance:** When you've profiled and proven safe code is too slow, AND you can prove your unsafe code is correct
- **Low-level data structures:** Implementing things like linked lists, custom allocators, lock-free queues
- **Hardware access:** Memory-mapped I/O, device drivers

Bad reasons:
- "I don't want to fight the borrow checker" (fix your design instead)
- "It might be faster" (benchmark first, unsafe is not automatically faster)
- "This is easier" (easy now, debugging undefined behavior later is not easy)

## Minimizing Unsafe: Safe Abstractions

The golden pattern in Rust: use unsafe internally, expose a safe API.

The standard library does this everywhere. `Vec<T>` uses raw pointers and manual memory management internally. But you never see any of that. The public API is completely safe.

```rust
/// A simple wrapper around a raw pointer that ensures
/// the pointer is always valid.
pub struct SafeBox<T> {
    ptr: *mut T,
}

impl<T> SafeBox<T> {
    pub fn new(value: T) -> Self {
        let ptr = Box::into_raw(Box::new(value));
        SafeBox { ptr }
    }

    pub fn get(&self) -> &T {
        // SAFETY: ptr was allocated by Box::new and hasn't been freed
        // because we only free in Drop.
        unsafe { &*self.ptr }
    }

    pub fn get_mut(&mut self) -> &mut T {
        // SAFETY: we have &mut self so no one else can access ptr
        unsafe { &mut *self.ptr }
    }
}

impl<T> Drop for SafeBox<T> {
    fn drop(&mut self) {
        // SAFETY: ptr was allocated by Box::new and is being freed exactly once
        unsafe {
            drop(Box::from_raw(self.ptr));
        }
    }
}

fn main() {
    let mut b = SafeBox::new(42);
    println!("{}", b.get());      // 42
    *b.get_mut() = 100;
    println!("{}", b.get());      // 100
}  // Properly freed here
```

Notice the `// SAFETY:` comments. This is a Rust convention. Every unsafe block should explain why the code is actually safe. It's a note to future maintainers (including yourself).

---

## Common Mistakes

**1. Using unsafe when safe alternatives exist**

```rust
// WRONG: using unsafe to bypass the borrow checker
fn bad_example(v: &mut Vec<i32>) {
    let ptr = v.as_mut_ptr();
    unsafe {
        *ptr.add(0) = 10;  // Why? Just use v[0] = 10;
    }
}

// RIGHT: use safe code
fn good_example(v: &mut Vec<i32>) {
    v[0] = 10;
}
```

**2. Not documenting safety invariants**

```rust
// BAD: no explanation
unsafe { *ptr = value; }

// GOOD: documented invariant
// SAFETY: ptr is guaranteed non-null because we just allocated it
// on line 42. No other reference to this memory exists because
// we hold the only &mut to the containing struct.
unsafe { *ptr = value; }
```

**3. Making unsafe blocks too large**

```rust
// BAD: entire function is unsafe
unsafe {
    let x = compute_something();  // This is safe, doesn't need to be here
    let y = format!("{}", x);     // This too
    *raw_ptr = y;                 // Only THIS needs unsafe
}

// GOOD: minimize the unsafe scope
let x = compute_something();
let y = format!("{}", x);
unsafe {
    *raw_ptr = y;  // Only the unsafe operation
}
```

**4. Assuming unsafe means fast**

Unsafe does not make code faster by itself. `v[i]` does a bounds check. `v.get_unchecked(i)` skips it. In a tight loop over millions of elements, that might matter. In most code, it's negligible. Profile first.

---

## Exercises

**Exercise 1:** Write a function `fn split_at_mut(slice: &mut [i32], mid: usize) -> (&mut [i32], &mut [i32])` using unsafe code. This is how the standard library's `split_at_mut` works internally. You need two mutable references into the same slice, which safe Rust won't allow. Use raw pointers to make it work. Add SAFETY comments.

**Exercise 2:** Use FFI to call the C `strlen` function. Declare it with `extern "C"`, create a `CString`, pass its pointer, and print the result. You will need `std::ffi::CString`.

**Exercise 3:** Create a safe abstraction called `OnceCell<T>` that can be written to exactly once. Internally use `Option<T>` with an `UnsafeCell`. Expose a safe API with `fn set(&self, value: T) -> Result<(), T>` and `fn get(&self) -> Option<&T>`. (This is a simplified version of what's in the standard library.)

**Exercise 4:** Write a function that takes a `&[u8]` and uses unsafe code to cast it to a `&str` without the UTF-8 validation that `std::str::from_utf8` performs. Call it `fn from_utf8_unchecked_safe(bytes: &[u8]) -> &str`. Document the safety requirements. Then write a safe wrapper that does validate UTF-8 first and then calls the unsafe version.

**Exercise 5:** Benchmark the difference between `v[i]` (bounds-checked) and `unsafe { *v.get_unchecked(i) }` in a tight loop summing a million integers. Use `std::time::Instant` to measure. Is the difference significant?
