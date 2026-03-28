# Lesson 03: How Memory Works

## What you'll learn
- How your computer's memory actually works at the hardware level
- What the stack is and why it is fast
- What the heap is and why it is flexible
- How pointers connect stack data to heap data
- How Rust types map to stack and heap
- Why "who frees the memory" is the central question

This lesson gives you the mental model you need before learning ownership. Without this, the ownership rules feel arbitrary. With this, they feel inevitable.

---

## RAM: A Giant Array of Bytes

Your computer has RAM. Think of it as a giant array of bytes, numbered from 0 to however many gigabytes you have. Address 0, address 1, address 2, all the way up to billions.

When your program runs, the operating system gives it a chunk of this memory. That chunk is divided into regions, and two of them matter for this discussion: the stack and the heap.

---

## The Stack: Fast, Automatic, Fixed-Size

The stack is a region of memory that grows and shrinks automatically as functions are called and return. Every time you call a function, a new "stack frame" is pushed on top. When the function returns, its frame is popped off.

Think of it like a stack of sticky notes on your desk. Each function call adds a note on top. When the function finishes, you peel off the top note and throw it away.

```
MEMORY ADDRESS    CONTENT
-----------       -------
0x7fff0040        main's variables      <-- bottom of stack
0x7fff0030        calculate's variables <-- called by main
0x7fff0020        helper's variables    <-- called by calculate (TOP)
```

When `helper` returns, its memory is gone. When `calculate` returns, its memory is gone too. This cleanup is automatic and instant -- just move the stack pointer back.

Here is the key limitation: every item on the stack must have a known, fixed size. The CPU needs to know exactly how many bytes to reserve for each frame. An `i32` is always 4 bytes. A `bool` is always 1 byte. A `[i32; 10]` is always 40 bytes. The compiler calculates this at compile time.

### What Lives on the Stack

All the types you have used so far: integers, floats, booleans, chars, fixed-size arrays, tuples of stack types. They all have a size known at compile time.

```rust
fn main() {
    let x: i32 = 42;       // 4 bytes on the stack
    let y: bool = true;    // 1 byte on the stack
    let z: f64 = 3.14;     // 8 bytes on the stack
    let arr: [i32; 3] = [1, 2, 3]; // 12 bytes on the stack
}
```

Stack allocation is essentially free. The CPU just moves a pointer. No searching, no bookkeeping, no cleanup logic. That is why it is fast.

---

## The Heap: Flexible, Manual, Slower

What if you do not know the size until runtime? A user types a string -- you do not know how long it is until the program runs. A function builds a list -- it might have 3 items or 3 million. These cannot go on the stack because the compiler does not know how much space to reserve.

The heap is a big pool of memory. When you need space for something whose size is not known at compile time, you ask the memory allocator for a chunk of heap memory.

The allocator finds a free block big enough, marks it as "in use," and gives you a pointer (the memory address of that block). You use the data through that pointer. When you are done, you must tell the allocator to mark that block as "free" again.

```
HEAP MEMORY:
+--------+--------+--------+--------+--------+
| "hello | FREE   | [1,2,3 | FREE   | "world |
| world" |        | ,4,5]  |        | !"     |
+--------+--------+--------+--------+--------+
   ^                  ^                  ^
   |                  |                  |
   ptr_a             ptr_b             ptr_c   (pointers on the stack)
```

The pointers themselves (ptr_a, ptr_b, ptr_c) live on the stack. They are just numbers -- memory addresses. Fixed size (8 bytes on a 64-bit system). The actual data they point to lives on the heap.

Heap allocation is slower than the stack because the allocator has to search for a free block and track what is in use.

---

## How Rust Types Map to Stack and Heap

A `String` in Rust is a good example of how stack and heap work together. The `String` struct itself lives on the stack and contains three fields: a pointer to the heap data, the current length, and the capacity (how much space was allocated).

```
STACK (fast, fixed-size)          HEAP (flexible, slower)
+-------------------+             +-------------------+
| x: i32 = 42      |             | "hello world"     | <-- actual text
| y: bool = true    |          +->+-------------------+
| s: String --------+----------+
|   ptr, len, cap   |   <-- String metadata on stack,
+-------------------+       actual text data on heap
```

The `String` metadata is always 24 bytes on the stack (pointer + length + capacity, each 8 bytes on 64-bit). The actual text can be any length and lives on the heap.

```rust
fn main() {
    let s = String::from("hello");
    // Stack: s = { ptr: 0x..., len: 5, cap: 5 }
    // Heap at ptr: ['h', 'e', 'l', 'l', 'o']

    println!("Length: {}", s.len());        // 5
    println!("Capacity: {}", s.capacity()); // 5
}
```

Other heap-allocated types work the same way: `Vec<T>` (pointer + length + capacity), `Box<T>` (just a pointer), `HashMap<K, V>` (pointer to internal storage).

**Coming from Python:** In Python, everything is on the heap. Even `x = 5` creates a heap-allocated integer object. Python hides this from you. Rust puts simple values on the stack and only uses the heap when needed. That is why Rust uses less memory and runs faster.

---

## The Central Question: Who Frees the Memory?

Stack memory takes care of itself. When a function returns, its stack frame disappears. No action needed.

Heap memory is the problem. Someone has to tell the allocator "I am done with this block, mark it as free." If nobody does, the memory leaks -- it is occupied forever, wasting RAM. If someone does it twice, the allocator's bookkeeping gets corrupted. If someone does it and then another part of the code keeps using the freed memory, you get data corruption or a security vulnerability.

This question -- who frees the heap memory, and when -- is the entire reason Rust has ownership. Different languages answer it differently:

- **C:** The programmer calls `free()` manually. Maximum control, maximum room for mistakes.
- **Python/Java/Go:** A garbage collector runs in the background and frees memory when nothing references it anymore. Convenient but costs performance.
- **Rust:** The compiler tracks which variable "owns" each piece of heap data. When that variable goes out of scope, the compiler inserts the cleanup code automatically. No GC, no manual free, no mistakes possible.

The next lesson shows you exactly what happens when C and GC languages get this wrong. Then lesson 05 teaches you Rust's ownership rules that prevent all of it.

---

## Common Mistakes

**Thinking stack and heap are just implementation details.** They are not. Understanding where your data lives is essential to understanding why Rust moves Strings but copies integers, why references have lifetimes, and why some types need `Box` to go on the heap.

**Thinking the heap is "bad" and the stack is "good."** The heap is essential for any data whose size varies at runtime. The issue is not using the heap -- it is managing heap memory correctly. Rust makes heap management safe and automatic.

**Thinking Python has no heap.** It does. Every Python object is heap-allocated. Python just hides it. When you learn Rust and see explicit heap allocation, you are not learning something new -- you are seeing what was always there, made visible.

---

## Exercises

**Exercise 1:** For each of the following Rust types, state whether the value itself lives on the stack or involves heap allocation: `i32`, `String`, `bool`, `Vec<i32>`, `[u8; 100]`, `(i32, f64)`, `Box<i32>`.

**Exercise 2:** Draw a diagram showing what memory looks like when you create a `Vec<i32>` containing `[10, 20, 30]`. Show the stack portion (pointer, length, capacity) and the heap portion (the actual data). What happens to both portions when the `Vec` goes out of scope?

**Exercise 3:** Explain in your own words why stack allocation is faster than heap allocation. What does the CPU have to do for each?

**Exercise 4:** A Python program creates a list with a million elements. A Rust program creates a `Vec` with a million elements. Both hold the same data. Explain why the Rust program likely uses less total memory than the Python program.

**Exercise 5:** You have a function that reads a file and returns its contents as a string. The file could be any size. Explain why the return value must involve heap allocation and cannot live entirely on the stack.
