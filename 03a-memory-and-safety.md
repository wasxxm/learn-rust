# Lesson 03a: How Memory Really Works (And How It Goes Wrong)

## What you'll learn
- How your computer's memory actually works at the hardware level
- What the stack and heap look like in real programs
- The four memory bugs that have cost the industry billions of dollars
- How attackers exploit these bugs to take over systems
- Why garbage collectors and manual memory are both flawed
- How Rust's ownership model eliminates all of this

This lesson is a deep dive into the "why" behind ownership. Lesson 03 gave you the rules. This lesson shows you the fire that those rules were built to prevent.

---

## How Memory Actually Works at the Hardware Level

Your computer has RAM. Think of it as a giant array of bytes, numbered from 0 to however many gigabytes you have. Address 0, address 1, address 2, all the way up to billions.

When your program runs, the operating system gives it a chunk of this memory. That chunk is divided into regions, and two of them matter for this discussion.

### The Stack: A Scratch Pad With Strict Rules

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

What if you do not know the size until runtime? That is where the heap comes in.

### The Heap: A Warehouse You Manage Yourself

The heap is a big pool of memory. When you need space for something whose size is not known at compile time -- a user's input string, a list that grows, a file's contents -- you ask the allocator for a chunk of heap memory.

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

This setup works but it creates a fundamental question: who is responsible for telling the allocator to free the memory? Get this wrong and you have a bug. Get it very wrong and you have a security vulnerability.

---

## The Four Memory Bugs That Broke the Internet

These are not theoretical. These bugs have caused billions of dollars in damage, enabled nation-state hacking, and compromised millions of systems. Microsoft reported in 2019 that 70% of their security vulnerabilities over the past 12 years were memory safety issues. Google found the same ratio in Chrome. These are the specific bugs responsible.

### Bug 1: Use-After-Free

You free a block of memory, then keep using the pointer that still points to it.

Imagine returning a library book but keeping a photocopy of the library card. You go back to the shelf where the book was, but someone else's book is there now. You start reading it thinking it is yours.

```c
// C code -- this compiles and runs, silently wrong
char *name = malloc(10);
strcpy(name, "Alice");
free(name);              // memory is freed

// Later, someone else allocates memory
char *data = malloc(10);
strcpy(data, "EVIL_CODE");

// The old pointer still exists and might point to the new data
printf("%s\n", name);    // might print "EVIL_CODE" or crash or anything
```

In memory, what happened:

```
STEP 1: malloc gives you address 0x1000
  0x1000: [A][l][i][c][e][\0][...][...]
  name = 0x1000

STEP 2: free(name) -- block at 0x1000 is marked "available"
  0x1000: [available for reuse]
  name = 0x1000  <-- pointer still holds the old address!

STEP 3: someone else gets the same block
  0x1000: [E][V][I][L][_][C][O][D]
  data = 0x1000
  name = 0x1000  <-- both point to the same memory!
```

This is the most exploited memory bug in history. Attackers craft inputs that trigger the free, then fill the freed memory with their own data (like a fake function pointer). When the program uses the stale pointer, it jumps to the attacker's code.

**Real-world example:** CVE-2021-21224 in Chrome's V8 engine. A use-after-free in the JavaScript engine let attackers run arbitrary code just by getting a user to visit a webpage. This class of bug has been used in Stuxnet, in iPhone jailbreaks, and in countless browser exploits.

**How Rust prevents it:** After a move, the original variable is dead. The compiler will not let you use it. There is no way to have a dangling pointer to freed memory because the compiler tracks ownership and refuses to compile code that would create one.

### Bug 2: Double Free

You free the same memory twice. The allocator gets confused because it thinks the block was freed, then freed again. This corrupts the allocator's internal bookkeeping.

Imagine returning the same library book twice. The librarian marks the slot as empty, puts another book there, then you "return" the ghost book again. Now the librarian thinks that slot is empty when it is actually occupied. The next person who asks for a book gets one that someone else is still reading.

```c
// C code
char *data = malloc(100);
free(data);
free(data);  // double free -- corrupts the allocator's metadata
```

What happens inside the allocator:

```
free list: [block_A] -> [block_B] -> NULL

After first free(data):
free list: [data_block] -> [block_A] -> [block_B] -> NULL

After second free(data):
free list: [data_block] -> [data_block] -> [block_A] -> ...
                ^               |
                +---------------+  CIRCULAR! Allocator is now broken.
```

Attackers exploit this by carefully controlling what gets allocated after the double free. They can trick the allocator into handing out overlapping memory blocks, letting them overwrite critical data structures.

**How Rust prevents it:** Only one owner at a time. When the owner goes out of scope, drop runs exactly once. You cannot free something twice because after the first drop, no variable owns it. There is nothing left to drop.

### Bug 3: Buffer Overflow

You write past the end of an allocated block, overwriting whatever memory comes next. This is the oldest and most famous memory bug. The Morris Worm in 1988 used buffer overflows. They are still being discovered in 2025.

Imagine you have 10 parking spots. Someone parks 15 cars. The last 5 cars are parked on the sidewalk, in people's gardens, blocking the fire exit.

```c
// C code
char buffer[10];
strcpy(buffer, "This string is way too long for the buffer");
// The extra characters overwrite whatever is next in memory
```

What happens in memory:

```
BEFORE overflow:
  [buffer: 10 bytes][return_address][saved_registers]

AFTER overflow:
  [This stri][ng is way ][too long f]...
              ^
              return address is now overwritten with "ng is way "
```

The classic attack: overwrite the function's return address on the stack. When the function returns, instead of going back to the caller, it jumps to the attacker's code. This is called a "stack smash."

Modern systems have mitigations (stack canaries, ASLR, DEP/NX), but attackers keep finding ways around them. The fundamental problem is that C and C++ do not check array bounds.

**How Rust prevents it:** Array and vector access is bounds-checked at runtime. `v[10]` on a 5-element vector panics immediately instead of silently corrupting memory. The program crashes cleanly rather than being taken over. For performance-critical code, you can use `.get_unchecked()` in unsafe blocks, but you have to explicitly opt in.

### Bug 4: Data Races

Two threads access the same memory at the same time, and at least one of them is writing. The result depends on which thread runs first -- it is nondeterministic. Your program might work correctly 999 times and corrupt data on the 1000th run.

Imagine two people editing the same Google Doc with no conflict resolution. One person types "yes" while the other types "no" in the same spot. The result might be "yno" or "nes" or something else entirely. You get garbage.

```c
// C code -- data race
int counter = 0;

// Thread 1                    // Thread 2
counter = counter + 1;         counter = counter + 1;
```

What can happen at the CPU instruction level:

```
Thread 1: READ counter (gets 0)
Thread 2: READ counter (gets 0)
Thread 1: ADD 1 (result: 1)
Thread 2: ADD 1 (result: 1)
Thread 1: WRITE counter (writes 1)
Thread 2: WRITE counter (writes 1)

Final value: 1 (should be 2!)
```

One increment was lost. In financial software, this loses money. In medical devices, this endangers patients. In databases, this corrupts records.

**How Rust prevents it:** The ownership rules say you can have either one mutable reference OR many immutable references, never both. This is exactly the rule that prevents data races. If two threads could both write to the same data, the compiler refuses to compile the program. You must use synchronization primitives like Mutex or channels, and the compiler verifies you use them correctly.

---

## Why Garbage Collectors Are Not Enough

Python, Java, Go, and JavaScript all use garbage collectors. The GC automatically frees memory when nothing references it anymore. This prevents use-after-free and double-free. So why not just use a GC?

**Cost 1: Unpredictable pauses.** The GC runs at arbitrary times and pauses your program. In a video game, that is a dropped frame. In a trading system, that is missed opportunities. In a web server, that is a latency spike. Go has worked hard to keep GC pauses under a millisecond, but they still happen. Rust has zero pauses because there is no GC.

**Cost 2: Higher memory usage.** The GC needs to keep objects alive until it can prove nothing references them. It also needs its own bookkeeping data structures. In practice, garbage-collected programs use 2-5x more memory than equivalent Rust programs.

**Cost 3: GC does not prevent data races.** Python's GIL hides this by making threads mostly single-threaded. Java and Go still have data races -- the GC does not help with concurrent access to shared mutable state.

**Cost 4: GC does not prevent buffer overflows in native code.** Many Python libraries (NumPy, TensorFlow) are written in C. A buffer overflow in that C code is just as exploitable as in any other C program. The GC protects the Python layer but not the native extensions.

**Cost 5: Nondeterministic cleanup.** When exactly does a file handle get closed? A database connection released? A lock freed? With a GC, you do not know. Rust drops resources at exactly the closing brace. Always.

---

## Why Manual Memory Management Is Not Enough

C gives you full control. You allocate when you want, free when you want. Maximum performance, zero overhead.

The problem is humans. In a million-line codebase maintained by hundreds of developers over decades, someone will forget a `free()`. Someone will free twice. Someone will use a pointer after freeing. Someone will write past a buffer.

This is not a skill issue. The best C programmers in the world, working on the most scrutinized codebases (Linux kernel, OpenSSL, Chrome), still produce these bugs regularly. OpenSSL's Heartbleed bug in 2014 was a buffer over-read in code reviewed by many experienced developers. It exposed private keys for millions of servers.

The industry tried to fix this with tools: static analyzers, sanitizers (AddressSanitizer, Valgrind), fuzzing, code review. These help but they catch bugs after they are written. They are not complete -- they miss things. They slow down development. And they cannot prove absence of bugs, only presence.

Rust's ownership model is different because it prevents these bugs from being written in the first place. The compiler is not a tool you run after the fact. It is a gate that your code must pass through before it can ever run. If your code has a memory bug, it does not compile. Period.

---

## The Ownership Solution in Context

Here is the full picture, all three approaches side by side.

```
              Manual (C)          GC (Python/Java)        Ownership (Rust)
              ----------          ----------------        ----------------
Performance   Excellent           Good (GC pauses)        Excellent
Memory use    Minimal             2-5x higher             Minimal
Use-after-    Possible            Impossible (GC)         Impossible (compile)
  free
Double-free   Possible            Impossible (GC)         Impossible (compile)
Buffer        Possible            Prevented in managed    Prevented (bounds
  overflow                        code, not in native     checks at runtime)
Data races    Possible            Possible (except        Impossible (compile)
                                  Python's GIL)
Cleanup       Deterministic       Nondeterministic        Deterministic
              (manual)            (whenever GC runs)      (at closing brace)
Learning      Medium              Easy                    Hard (ownership)
  curve
```

Rust is harder to learn. That is the tradeoff. You spend more time upfront fighting the compiler. In exchange, entire categories of bugs become impossible. Not unlikely. Not caught by tests. Impossible.

The struggle you feel learning ownership is the compiler teaching you to think about memory correctly. Once it clicks, you write better code in every language -- even Python.

---

## Common Mistakes

**Thinking "this cannot happen to me."** It can. Memory bugs are not caused by bad programmers. They are caused by the inherent difficulty of tracking memory lifetimes across a large codebase over time. Rust removes that burden from humans entirely.

**Thinking GC solves everything.** It solves use-after-free and double-free in managed code. It does not solve data races, buffer overflows in native extensions, unpredictable latency, or high memory usage.

**Thinking unsafe Rust defeats the purpose.** Unsafe Rust exists for specific low-level operations (FFI, custom data structures). It is contained, documented, and auditable. The vast majority of Rust code is safe. A program with 1% unsafe code and 99% safe code is vastly more secure than a program written entirely in C.

---

## Exercises

**Exercise 1:** In your own words, explain why a use-after-free bug is dangerous. Draw a diagram showing what happens in memory when pointer A frees a block and pointer B later gets the same block from the allocator.

**Exercise 2:** Write a Python program that creates a list, deletes it with `del`, then tries to use it. What happens? Now think about what would happen in C. What would happen in Rust? Explain the difference.

**Exercise 3:** Explain why a garbage collector cannot prevent data races. Give an example of two threads accessing a shared Python list simultaneously and producing an incorrect result. (Hint: Python's GIL actually prevents this specific case -- explain why, and explain why other GC languages like Java do not have this protection.)

**Exercise 4:** A C program has a function that allocates a buffer of 256 bytes, reads user input into it using `gets()`, and returns. Explain step by step how an attacker could use this to execute arbitrary code. Then explain which specific Rust feature prevents this attack.

**Exercise 5:** Look up CVE-2014-0160 (Heartbleed). In one paragraph, explain what kind of memory bug it was, what data it exposed, and how Rust's type system would have prevented it.
