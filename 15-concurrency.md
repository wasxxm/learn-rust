# Lesson 15: Concurrency

## What you'll learn
- How Rust prevents data races at compile time
- Creating and managing threads
- Message passing with channels
- Shared state with Mutex and Arc
- The Send and Sync traits
- Common concurrency patterns and pitfalls

---

## Fearless Concurrency

Coming from Python, multithreading is messy. The GIL (Global Interpreter Lock) means only one thread runs Python code at a time. For real parallelism, you use multiprocessing, which is clunky. And if you do use threads (for I/O-bound work), data races are your problem to prevent.

In Rust, the ownership system prevents data races at compile time. If your code compiles, it does not have data races. Period.

### Why This Matters

Concurrency bugs are the hardest bugs to find. They happen intermittently, depend on timing, and are nearly impossible to reproduce reliably. In C/C++, data races cause undefined behavior -- your program might work fine in testing and corrupt data in production. In Python, the GIL papers over the problem by limiting parallelism. Java has synchronized blocks but forgetting one causes silent corruption.

Rust's ownership model was not originally designed for concurrency, but it turned out to be a perfect fit. The rule "one mutable reference OR many immutable references" is exactly what prevents data races. The compiler enforces thread safety at compile time, not runtime. This is what "fearless concurrency" means -- you can write parallel code with confidence that if it compiles, it is free of data races. No other mainstream language offers this guarantee.

### The Kitchen Analogy

In Python, multithreading is like multiple cooks in a kitchen with no rules. They bump into each other, grab the same knife, and things go wrong. The GIL is like a single-oven rule -- only one cook can bake at a time, which limits throughput.

In Rust, the compiler is a kitchen manager. Before the restaurant opens, the manager assigns stations, tools, and responsibilities so no two cooks ever reach for the same knife. If the assignment doesn't work out, the manager (compiler) rejects the plan before anyone starts cooking.

## Creating Threads

```rust
use std::thread;
use std::time::Duration;

fn main() {
    let handle = thread::spawn(|| {
        for i in 1..5 {
            println!("Spawned thread: {}", i);
            thread::sleep(Duration::from_millis(1));
        }
    });

    for i in 1..3 {
        println!("Main thread: {}", i);
        thread::sleep(Duration::from_millis(1));
    }

    handle.join().unwrap(); // wait for the spawned thread to finish
    println!("Both threads done.");
}
```

`thread::spawn` takes a closure and returns a `JoinHandle`. Calling `.join()` on the handle blocks the current thread until the spawned thread finishes. The `.unwrap()` handles the case where the spawned thread panicked.

## Why You Almost Always Need move

When a closure runs in a new thread, it might outlive the scope that created it. Rust won't let you borrow data that might be gone.

```rust
use std::thread;

fn main() {
    let message = String::from("hello from main");

    // This won't compile without move:
    // let handle = thread::spawn(|| {
    //     println!("{}", message); // borrows message -- but main might end first!
    // });

    // With move, the closure takes ownership:
    let handle = thread::spawn(move || {
        println!("{}", message); // message is now owned by this thread
    });

    // println!("{}", message); // ERROR: message was moved
    handle.join().unwrap();
}
```

The `move` keyword transfers ownership of captured variables into the closure. The spawned thread now owns the data, so there is no dangling reference risk.

## Spawning Multiple Threads

```rust
use std::thread;

fn main() {
    let mut handles = vec![];

    for i in 0..5 {
        let handle = thread::spawn(move || {
            println!("Thread {} reporting in", i);
            i * i
        });
        handles.push(handle);
    }

    let results: Vec<i32> = handles
        .into_iter()
        .map(|h| h.join().unwrap())
        .collect();

    println!("Results: {:?}", results);
}
```

Each thread gets its own copy of `i` (integers implement Copy, so `move` copies rather than moves). Each `join()` returns the value from the thread's closure.

## Message Passing with Channels

### The Mail Chute Analogy

A channel is like a mail chute in an apartment building. One side drops letters in (the sender), the other side picks them up (the receiver). The letters travel safely between floors (threads). Multiple people can drop letters into the same chute, but only one mailbox collects them.

Rust uses `mpsc`: multiple producer, single consumer. Many senders, one receiver.

```rust
use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();

    thread::spawn(move || {
        let message = String::from("hello from thread");
        tx.send(message).unwrap();
        // println!("{}", message); // ERROR: message was moved into the channel
    });

    let received = rx.recv().unwrap(); // blocks until a message arrives
    println!("Got: {}", received);
}
```

`tx` is the transmitter (sender). `rx` is the receiver. `send` moves the value into the channel. `recv` blocks until a value arrives. `try_recv` returns immediately with `Ok(value)` or `Err` if nothing is available.

### Sending Multiple Messages

```rust
use std::sync::mpsc;
use std::thread;
use std::time::Duration;

fn main() {
    let (tx, rx) = mpsc::channel();

    thread::spawn(move || {
        let messages = vec![
            String::from("one"),
            String::from("two"),
            String::from("three"),
        ];

        for msg in messages {
            tx.send(msg).unwrap();
            thread::sleep(Duration::from_millis(200));
        }
        // tx is dropped here, closing the channel
    });

    // Iterate over received messages until the channel closes
    for received in rx {
        println!("Got: {}", received);
    }
    println!("Channel closed, all messages received.");
}
```

When the sender is dropped, the channel closes. The `for` loop on the receiver stops when the channel closes. This is clean and elegant.

### Multiple Senders

Clone the transmitter to create multiple producers.

```rust
use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();

    for i in 0..3 {
        let tx_clone = tx.clone();
        thread::spawn(move || {
            let msg = format!("Message from thread {}", i);
            tx_clone.send(msg).unwrap();
        });
    }

    // Drop the original sender so the channel can close
    drop(tx);

    for received in rx {
        println!("{}", received);
    }
}
```

Important: drop the original `tx` after cloning. Otherwise the channel never closes because the original sender still exists.

## Shared State with Mutex<T>

### The Bathroom Lock Analogy

Mutex is like a bathroom with a lock. Only one person can use it at a time. You lock the door (`mutex.lock()`), do your business (modify data), then unlock when you leave (the lock guard goes out of scope). If someone else wants in, they wait at the door until you are done.

```rust
use std::sync::Mutex;

fn main() {
    let counter = Mutex::new(0);

    {
        let mut num = counter.lock().unwrap();
        // num is a MutexGuard -- a smart pointer to the inner value
        *num += 1;
    } // MutexGuard is dropped here, lock is released

    println!("Counter: {}", counter.lock().unwrap()); // 1
}
```

`lock()` returns a `MutexGuard`. This is a smart pointer that dereferences to the inner value and releases the lock when dropped. The `.unwrap()` handles the case where another thread panicked while holding the lock (called "poisoning").

### Mutex + Arc: Sharing Across Threads

Mutex alone is not enough. You need a way to share the Mutex between threads. `Rc` is not thread-safe. `Arc` (Atomic Reference Counting) is.

```rust
use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let counter = Arc::new(Mutex::new(0));
    let mut handles = vec![];

    for _ in 0..10 {
        let counter = Arc::clone(&counter);
        let handle = thread::spawn(move || {
            let mut num = counter.lock().unwrap();
            *num += 1;
        });
        handles.push(handle);
    }

    for handle in handles {
        handle.join().unwrap();
    }

    println!("Final count: {}", *counter.lock().unwrap()); // 10
}
```

`Arc::clone` is cheap (atomic increment). Each thread gets its own `Arc` that points to the same `Mutex`. The Mutex ensures only one thread modifies the counter at a time. Arc ensures the data lives long enough.

This pattern -- `Arc<Mutex<T>>` -- is the standard way to share mutable state between threads. Remember it.

## Send and Sync Traits

These are marker traits that the compiler uses to enforce thread safety.

**Send** means a type can be transferred to another thread. Moving it across a `thread::spawn` boundary requires Send.

**Sync** means a type can be referenced from multiple threads simultaneously. If `T` is Sync, then `&T` is Send.

Most types are automatically Send and Sync. The compiler derives them for you. The notable exceptions:

- **Rc<T> is NOT Send.** Its reference count is not atomic. Use `Arc<T>` instead.
- **RefCell<T> is NOT Sync.** Its borrow checking is not thread-safe. Use `Mutex<T>` instead.
- **Raw pointers are neither Send nor Sync.**

```rust
// Rc across threads: compiler error
// let data = Rc::new(5);
// thread::spawn(move || println!("{}", data)); // ERROR: Rc is not Send

// Fix: use Arc
use std::sync::Arc;
use std::thread;

fn main() {
    let data = Arc::new(5);
    let data_clone = Arc::clone(&data);
    thread::spawn(move || println!("{}", data_clone)).join().unwrap();
}
```

The compiler enforces this automatically. If you accidentally use Rc across threads, it tells you.

## Deadlocks

A deadlock happens when two threads each hold a lock the other needs. Neither can proceed. The program freezes forever.

Example: Thread 1 locks A then waits for B. Thread 2 locks B then waits for A. Neither can proceed.

```rust
// DEADLOCK -- Thread 1: lock_a then lock_b. Thread 2: lock_b then lock_a.
// let _a = a.lock().unwrap();   // Thread 1 holds A
// let _b = b.lock().unwrap();   // Thread 1 waits for B
//
// let _b = b.lock().unwrap();   // Thread 2 holds B
// let _a = a.lock().unwrap();   // Thread 2 waits for A -- stuck forever
```

**How to avoid deadlocks:**
1. Always acquire locks in the same order across all threads.
2. Hold locks for the shortest time possible.
3. Use channels instead of shared state when you can.
4. Use `try_lock()` which returns immediately instead of blocking.

## Common Patterns

### Worker Pool (Producer-Consumer)

```rust
use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();

    // Spawn 4 worker threads that produce results
    let mut handles = vec![];
    for id in 0..4 {
        let tx = tx.clone();
        let handle = thread::spawn(move || {
            let result = id * id; // simulate work
            tx.send((id, result)).unwrap();
        });
        handles.push(handle);
    }
    drop(tx); // close channel after all producers are set up

    // Consumer: main thread collects results
    for (id, result) in rx {
        println!("Worker {} produced {}", id, result);
    }

    for handle in handles {
        handle.join().unwrap();
    }
}
```

### Shared Accumulator

```rust
use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let total = Arc::new(Mutex::new(0i32));
    let numbers = Arc::new(vec![1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    let mut handles = vec![];

    // Two threads each sum half the numbers
    for chunk_start in [0usize, 5] {
        let total = Arc::clone(&total);
        let numbers = Arc::clone(&numbers);
        handles.push(thread::spawn(move || {
            let partial: i32 = numbers[chunk_start..chunk_start + 5].iter().sum();
            *total.lock().unwrap() += partial;
        }));
    }
    for h in handles { h.join().unwrap(); }
    println!("Sum: {}", *total.lock().unwrap()); // 55
}
```

---

## Common Mistakes

**Mistake 1: Using Rc across threads.** Rc is not Send. Use Arc instead.

**Mistake 2: Forgetting Arc when using Mutex across threads.** If you move a bare Mutex into one thread's closure, you can't use it from another. Wrap in Arc and clone for each thread.

**Mistake 3: Deadlocks from inconsistent lock ordering**

Always acquire multiple locks in the same order. If thread A locks X then Y, thread B should also lock X then Y. Never Y then X.

**Mistake 4: Holding locks too long**

```rust
// BAD: lock held during expensive work, blocks other threads
// let guard = data.lock().unwrap();
// expensive_computation(&guard);

// GOOD: copy data out, release lock, then compute
let snapshot = { let g = data.lock().unwrap(); g.clone() };
// expensive_computation(&snapshot); // lock is already released
```

---

## Exercises

**Exercise 1:** Spawn 5 threads. Each thread should compute the sum of a range of numbers (1-20, 21-40, 41-60, 61-80, 81-100). Use channels to send results back to the main thread. Print the total sum (should be 5050).

**Exercise 2:** Create a shared `Vec<String>` using `Arc<Mutex<Vec<String>>>`. Spawn 3 threads that each push a unique message into the vector. After all threads finish, print the vector contents.

**Exercise 3:** Build a simple producer-consumer system. One thread generates numbers 1 through 20 and sends them through a channel. Two consumer threads (use `Arc<Mutex<mpsc::Receiver<i32>>>`) receive numbers and print them with their thread ID. This exercises both channels and shared state.

**Exercise 4:** Write a program that demonstrates a deadlock (like the example above), then fix it by ensuring consistent lock ordering. Comment both versions so the difference is clear.

**Exercise 5:** Create a parallel word counter. Given a vector of strings (sentences), split the work across multiple threads. Each thread counts words in its chunk. Combine the results using either channels or `Arc<Mutex<T>>`. Compare both approaches in your code.
