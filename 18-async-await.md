# Lesson 18: Async/Await

**What you'll learn:**
- Why async programming exists and when to use it
- How async/await works in Rust compared to Python's asyncio
- The Future trait and how tasks get executed
- Using the tokio runtime
- Running multiple tasks concurrently with join! and select!
- Common async pitfalls and how to avoid them

---

## Why Async?

Every thread you spawn gets its own stack (usually 2-8 MB). Spawn 10,000 threads and you need 20-80 GB of stack space alone. Context switching between threads is also expensive. The OS has to save and restore registers, flush caches, etc.

Async flips the model. Instead of one thread per task, you have a small pool of threads handling thousands of tasks. When a task is waiting on I/O (network, disk, etc.), it yields control so another task can run on that same thread.

**Think of it this way.** Threads are like hiring a new waiter for each table at a restaurant. With 500 tables, you need 500 waiters bumping into each other in the kitchen. Async is like one waiter who takes an order at table 1, walks to table 2 while the kitchen prepares the food, takes another order, checks if table 1's food is ready, delivers it, moves on. One waiter, many tables. The waiter never stands around waiting -- they always find something useful to do.

## Coming from Python: This Will Feel Familiar

Rust's async/await is heavily inspired by the same model Python uses with asyncio.

| Python | Rust |
|---|---|
| `async def fetch()` | `async fn fetch()` |
| `await response` | `response.await` |
| `asyncio.run(main())` | `#[tokio::main]` |
| `asyncio.gather(a, b)` | `tokio::join!(a, b)` |
| `asyncio.create_task(x)` | `tokio::spawn(x)` |

The big syntax difference: Python puts `await` before the expression, Rust puts `.await` after it.

```rust
// Python: result = await fetch_data()
// Rust:
let result = fetch_data().await;
```

## The Future Trait

A Future is like an order ticket at a restaurant. It's not food yet, but it promises food will come. You hand the ticket to the kitchen (the runtime) and it tells you when your order is ready.

```rust
// You don't implement this yourself usually, but here's the idea:
trait Future {
    type Output;
    fn poll(self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<Self::Output>;
}

enum Poll<T> {
    Ready(T),    // Food is here!
    Pending,     // Still cooking, come back later
}
```

When you write `async fn`, Rust creates a type that implements Future for you. You never call `poll` manually. The runtime does that.

```rust
// This function returns a Future, not a String
async fn greet() -> String {
    "hello".to_string()
}

// Calling greet() does NOT execute the body.
// It just creates a Future. You must .await it.
let future = greet();       // Nothing happens yet
let result = future.await;  // NOW it runs
```

**Coming from Python:** Same behavior. `async def greet()` returns a coroutine object. It doesn't run until you `await` it.

## You Need a Runtime

Here is the key difference from Python. Python has `asyncio` built into the standard library. Rust's standard library has NO async runtime. You choose one yourself.

This is by design. Rust targets everything from embedded devices to web servers. One runtime does not fit all.

The most popular runtime is **tokio**. Others include async-std and smol.

## Setting Up Tokio

Add to your `Cargo.toml`:
```toml
[dependencies]
tokio = { version = "1", features = ["full"] }
```

The simplest async program:

```rust
#[tokio::main]
async fn main() {
    println!("Hello from async!");
    let data = fetch_data().await;
    println!("Got: {}", data);
}

async fn fetch_data() -> String {
    // Simulate async work
    tokio::time::sleep(std::time::Duration::from_secs(1)).await;
    "some data".to_string()
}
```

`#[tokio::main]` is a macro that sets up the tokio runtime and runs your async main function inside it. Under the hood it roughly expands to:

```rust
fn main() {
    tokio::runtime::Runtime::new()
        .unwrap()
        .block_on(async {
            // your async main body here
        });
}
```

## tokio::spawn vs .await

Think of `.await` as doing the work yourself. You stop what you are doing and wait for the result. `tokio::spawn` is like delegating the work to someone else. They do it in the background while you continue with your own tasks.

```rust
use tokio::time::{sleep, Duration};

async fn make_coffee() -> String {
    sleep(Duration::from_secs(2)).await;
    "coffee ready".to_string()
}

async fn make_toast() -> String {
    sleep(Duration::from_secs(3)).await;
    "toast ready".to_string()
}

#[tokio::main]
async fn main() {
    // Sequential: takes 5 seconds total
    let coffee = make_coffee().await;
    let toast = make_toast().await;

    // Concurrent with spawn: takes 3 seconds total
    let coffee_handle = tokio::spawn(make_coffee());
    let toast_handle = tokio::spawn(make_toast());
    let coffee = coffee_handle.await.unwrap();
    let toast = toast_handle.await.unwrap();

    println!("{}, {}", coffee, toast);
}
```

## join! and select!

`join!` runs multiple futures concurrently and waits for ALL of them to finish. Like `asyncio.gather` in Python.

```rust
use tokio::join;

#[tokio::main]
async fn main() {
    let (coffee, toast) = join!(make_coffee(), make_toast());
    println!("{}, {}", coffee, toast);
    // Both run concurrently. Total time = max(2, 3) = 3 seconds.
}
```

`select!` waits for the FIRST one to finish. Like `asyncio.wait` with `FIRST_COMPLETED`.

```rust
use tokio::select;

#[tokio::main]
async fn main() {
    select! {
        val = make_coffee() => println!("Coffee finished first: {}", val),
        val = make_toast() => println!("Toast finished first: {}", val),
    }
    // Only one branch runs. The other is cancelled.
}
```

## Async vs Threads: When to Use Which

**Use async for I/O-bound work:** network requests, file reads, database queries, anything where you spend time waiting. Async shines when you have thousands of connections to handle.

**Use threads for CPU-bound work:** number crunching, image processing, compression. These tasks never wait -- they need actual CPU time on actual cores.

```rust
// Good: async for I/O
async fn fetch_urls(urls: Vec<String>) {
    let mut handles = vec![];
    for url in urls {
        handles.push(tokio::spawn(async move {
            // reqwest::get(&url).await  -- I/O bound
        }));
    }
    for handle in handles {
        let _ = handle.await;
    }
}

// Good: threads for CPU work
fn process_images(images: Vec<Image>) {
    let handles: Vec<_> = images.into_iter().map(|img| {
        std::thread::spawn(move || {
            apply_filter(img)  // CPU-bound
        })
    }).collect();
}
```

## Async Blocks

You can create anonymous futures with `async {}` blocks. Like lambdas but async.

```rust
let future = async {
    let x = compute().await;
    x + 1
};
let result = future.await;
```

## A Brief Note on Pinning

Some futures contain references to their own data (self-referential types). If you move that future in memory, those internal references break. `Pin` prevents moving. You will encounter `Pin<Box<dyn Future>>` in trait objects. For now, just know that if the compiler asks you to pin something, wrap it with `Box::pin()`.

```rust
use std::pin::Pin;
use std::future::Future;

fn returns_future() -> Pin<Box<dyn Future<Output = String>>> {
    Box::pin(async {
        "hello".to_string()
    })
}
```

---

## Common Mistakes

**1. Blocking inside async code**

```rust
// WRONG: this blocks the entire thread
async fn bad() {
    std::thread::sleep(std::time::Duration::from_secs(5)); // blocks!
}

// RIGHT: use the async version
async fn good() {
    tokio::time::sleep(std::time::Duration::from_secs(5)).await; // yields!
}
```

If you must call blocking code (like a CPU-heavy function), use `tokio::task::spawn_blocking`.

**2. Forgetting to .await**

```rust
async fn fetch() -> String { "data".to_string() }

async fn oops() {
    fetch(); // Warning: future is never awaited! Nothing happens.
    let result = fetch().await; // Correct
}
```

**3. Holding a lock across an .await**

```rust
use std::sync::Mutex;

// WRONG: MutexGuard held across .await can cause deadlocks
async fn bad(data: &Mutex<Vec<String>>) {
    let mut guard = data.lock().unwrap();
    some_async_operation().await; // guard is still held!
    guard.push("new".to_string());
}

// RIGHT: drop the guard before awaiting
async fn good(data: &Mutex<Vec<String>>) {
    {
        let mut guard = data.lock().unwrap();
        guard.push("new".to_string());
    } // guard dropped here
    some_async_operation().await;
}
// Or use tokio::sync::Mutex which is async-aware.
```

**4. Futures not being Send**

`tokio::spawn` requires the future to be `Send` (safe to move between threads). If you hold a non-Send type across an `.await`, the compiler will complain.

---

## Exercises

**Exercise 1:** Write an async function `countdown(name: &str, n: u32)` that prints `"{name}: {i}"` for i from n down to 1, sleeping 1 second between each print. Then use `tokio::join!` to run two countdowns concurrently: one called "Alpha" from 5 and one called "Beta" from 3.

**Exercise 2:** Use `tokio::select!` to implement a timeout. Write an async function `slow_operation()` that sleeps for 10 seconds. Use select! to race it against a 2-second timeout. Print which one won.

**Exercise 3:** Write an async program that spawns 100 tasks using `tokio::spawn`. Each task should sleep for a random duration (0-100ms) then return its task number. Collect all results and print them in the order they were spawned. (Hint: the handles return results in spawn order, not completion order.)

**Exercise 4:** Create a simple async function that demonstrates the difference between sequential and concurrent execution. Measure the elapsed time for both approaches using `std::time::Instant::now()` and print the comparison.

**Exercise 5:** Write an async function that takes a `Vec<String>` of URLs (just use fake URLs as strings) and simulates fetching each one concurrently using `tokio::spawn`. Each "fetch" should sleep for a duration based on the URL length, then return the URL with " - done" appended. Print all results.
