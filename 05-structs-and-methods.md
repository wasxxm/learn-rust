# Lesson 05: Structs and Methods

**What you'll learn:**
- Defining and creating structs (Rust's version of classes, minus inheritance)
- Tuple structs and unit structs
- Adding methods with impl blocks
- &self, &mut self, and self in methods
- Associated functions and the ::new convention
- Debug printing with #[derive(Debug)]

---

## Structs: Custom Data Containers

**Coming from Python:** You know classes. Rust structs are like Python classes with only `__init__` and methods. No inheritance. No `__dict__`. Just fields and functions that operate on those fields.

**Analogy:** A struct is a blueprint for a custom container. You decide exactly what compartments it has and what type of thing goes in each compartment. A toolbox has a slot for a hammer (one shape), a slot for screwdrivers (different shape), and a slot for nails (yet another shape). The struct definition is the blueprint. Each instance is an actual toolbox filled with real tools.

---

## Defining Structs

```rust
struct User {
    username: String,
    email: String,
    sign_in_count: u64,
    active: bool,
}
```

Every field has a name and a type. That is it. No default values in the definition itself.

### Creating Instances

```rust
fn main() {
    let user1 = User {
        username: String::from("waseem"),
        email: String::from("waseem@example.com"),
        sign_in_count: 1,
        active: true,
    };

    println!("Username: {}", user1.username);
}
```

You must fill in every field. Rust does not have `None` as a default. If a field might be absent, you use `Option<T>` (covered in Lesson 06).

### Mutability

The entire struct instance is mutable or not. You cannot make individual fields mutable.

```rust
fn main() {
    let mut user1 = User {
        username: String::from("waseem"),
        email: String::from("waseem@example.com"),
        sign_in_count: 1,
        active: true,
    };

    user1.email = String::from("new@example.com"); // ok, user1 is mut
}
```

### Field Init Shorthand

If a variable has the same name as a field, you can skip the repetition. Just like JavaScript ES6 shorthand.

```rust
fn build_user(username: String, email: String) -> User {
    User {
        username,        // same as username: username
        email,           // same as email: email
        sign_in_count: 1,
        active: true,
    }
}
```

### Struct Update Syntax

Create a new struct using most of an old struct's values. Like `{...obj, field: newValue}` in JavaScript.

```rust
fn main() {
    let user1 = User {
        username: String::from("waseem"),
        email: String::from("waseem@example.com"),
        sign_in_count: 1,
        active: true,
    };

    let user2 = User {
        email: String::from("another@example.com"),
        ..user1  // take remaining fields from user1
    };

    // Careful: user1.username was MOVED into user2
    // println!("{}", user1.username); // ERROR: value moved
    println!("{}", user1.active);     // ok: bool is Copy
}
```

**Watch out:** The `..user1` syntax moves non-Copy fields. After this, `user1.username` and `user1.email` are gone because `String` is not Copy. But `active` (bool) and `sign_in_count` (u64) are Copy types, so `user1` can still use those.

---

## Tuple Structs

Sometimes you want a struct but naming every field feels like overkill. Tuple structs have types but no field names.

**Coming from Python:** These are like `namedtuple` but even simpler. They give a name to a tuple.

```rust
struct Color(i32, i32, i32);
struct Point(f64, f64, f64);

fn main() {
    let black = Color(0, 0, 0);
    let origin = Point(0.0, 0.0, 0.0);

    println!("Red component: {}", black.0);  // access by index
    println!("X coordinate: {}", origin.0);

    // Color and Point are different types even though both hold three numbers
    // let c: Color = origin; // ERROR: type mismatch
}
```

The main use is giving semantic meaning to a tuple. A `Color` is not a `Point` even if they have the same structure.

## Unit Structs

Structs with no fields at all. They sound useless but they are important for implementing traits (covered later).

```rust
struct AlwaysEqual;

fn main() {
    let _subject = AlwaysEqual;
}
```

You will see these again when we get to traits and generics.

---

## Adding Methods with impl Blocks

**Analogy:** A struct without methods is like a filing cabinet with no instructions. You know what is in each drawer, but you do not know what operations you can perform. Methods are the instructions taped to the side: "To get the full name, open drawer 1 and drawer 2 and combine them."

```rust
struct Rectangle {
    width: f64,
    height: f64,
}

impl Rectangle {
    fn area(&self) -> f64 {
        self.width * self.height
    }

    fn perimeter(&self) -> f64 {
        2.0 * (self.width + self.height)
    }
}

fn main() {
    let rect = Rectangle { width: 10.0, height: 5.0 };
    println!("Area: {}", rect.area());
    println!("Perimeter: {}", rect.perimeter());
}
```

**Coming from Python:** `&self` in Rust is like `self` in Python. The difference is that in Rust you must specify HOW you receive self: by reference, by mutable reference, or by value.

---

## The Three Flavors of self

### &self - Borrow immutably (most common)

The method can read fields but not modify them. The caller keeps ownership.

```rust
impl Rectangle {
    fn area(&self) -> f64 {
        self.width * self.height
    }
}
```

### &mut self - Borrow mutably

The method can modify fields. The caller keeps ownership but grants exclusive mutable access.

```rust
impl Rectangle {
    fn double_width(&mut self) {
        self.width *= 2.0;
    }
}

fn main() {
    let mut rect = Rectangle { width: 10.0, height: 5.0 };
    rect.double_width();
    println!("New width: {}", rect.width); // 20.0
}
```

### self - Take ownership (rare)

The method consumes the struct. After calling it, the caller can no longer use the instance. Used when the method transforms the struct into something else.

```rust
impl Rectangle {
    fn into_square(self) -> Rectangle {
        Rectangle {
            width: self.width,
            height: self.width,
        }
    }
}

fn main() {
    let rect = Rectangle { width: 10.0, height: 5.0 };
    let square = rect.into_square();
    // println!("{}", rect.width); // ERROR: rect was moved
    println!("Square: {}x{}", square.width, square.height);
}
```

---

## Associated Functions (No self)

Functions inside `impl` that do NOT take `self` as first parameter. Called with `::` syntax, not dot syntax.

**Coming from Python:** These are like `@staticmethod` or `@classmethod`. The most common use is as a constructor.

```rust
impl Rectangle {
    fn new(width: f64, height: f64) -> Rectangle {
        Rectangle { width, height }
    }

    fn square(size: f64) -> Rectangle {
        Rectangle { width: size, height: size }
    }
}

fn main() {
    let rect = Rectangle::new(10.0, 5.0);
    let sq = Rectangle::square(7.0);
    println!("Rect area: {}", rect.area());
    println!("Square area: {}", sq.area());
}
```

### The ::new Convention

Rust has no constructors. No `__init__`. Instead, the convention is to write an associated function called `new` that returns an instance. Everybody does this. Follow the convention.

```rust
impl User {
    fn new(username: String, email: String) -> User {
        User {
            username,
            email,
            sign_in_count: 1,
            active: true,
        }
    }
}

fn main() {
    let user = User::new(
        String::from("waseem"),
        String::from("waseem@example.com"),
    );
}
```

---

## Multiple impl Blocks

You can split methods across multiple `impl` blocks. They all apply to the same struct.

```rust
impl Rectangle {
    fn area(&self) -> f64 {
        self.width * self.height
    }
}

impl Rectangle {
    fn can_hold(&self, other: &Rectangle) -> bool {
        self.width > other.width && self.height > other.height
    }
}
```

This is legal and sometimes useful when organizing code or when dealing with traits (later). Usually you just use one `impl` block.

---

## Debug Printing with #[derive(Debug)]

**Coming from Python:** In Python you define `__repr__` to print objects nicely. In Rust you derive the `Debug` trait.

Without `Debug`, you cannot print a struct:

```rust
struct Point { x: f64, y: f64 }

fn main() {
    let p = Point { x: 1.0, y: 2.0 };
    // println!("{}", p);   // ERROR: Point doesn't implement Display
    // println!("{:?}", p); // ERROR: Point doesn't implement Debug
}
```

Add `#[derive(Debug)]` above the struct definition:

```rust
#[derive(Debug)]
struct Point {
    x: f64,
    y: f64,
}

fn main() {
    let p = Point { x: 1.0, y: 2.0 };
    println!("{:?}", p);   // Point { x: 1.0, y: 2.0 }
    println!("{:#?}", p);  // pretty-printed, multi-line version
}
```

`{:?}` gives compact debug output. `{:#?}` gives pretty-printed output with indentation. Both are invaluable for debugging.

You can also use the `dbg!` macro which prints to stderr with file/line info:

```rust
fn main() {
    let p = Point { x: 1.0, y: 2.0 };
    dbg!(&p);  // prints [src/main.rs:10] &p = Point { x: 1.0, y: 2.0 }
}
```

---

## Common Mistakes

### Forgetting &self

```rust
impl Rectangle {
    fn area() -> f64 {  // ERROR: no self parameter
        self.width * self.height  // what is self?
    }
}
```

Without `&self`, this is an associated function. It has no access to any instance.

### Trying to mutate through &self

```rust
impl BankAccount {
    fn deposit(&self, amount: f64) {  // should be &mut self
        self.balance += amount;  // ERROR: cannot mutate through immutable ref
    }
}
```

### Ownership confusion with methods

```rust
fn main() {
    let rect = Rectangle::new(10.0, 5.0);
    let square = rect.into_square();  // rect is consumed
    println!("{}", rect.area());      // ERROR: rect was moved
}
```

If a method takes `self` (not `&self`), calling it consumes the instance.

---

## Exercises

**Exercise 1:** Define a `Student` struct with fields `name` (String), `grades` (Vec<f64>), and `active` (bool). Add a `new` associated function that takes a name and returns a student with an empty grades vector and active set to true. Add a method `add_grade(&mut self, grade: f64)` and a method `average(&self) -> f64`.

**Exercise 2:** Define a `Circle` struct with a `radius: f64` field. Implement `new`, `area`, `circumference`, and a method `is_larger_than(&self, other: &Circle) -> bool`. Use `std::f64::consts::PI`.

**Exercise 3:** Create a `Config` struct with fields like `debug_mode: bool`, `max_retries: u32`, `timeout_seconds: u64`. Use struct update syntax to create a "production" config from a "development" config that only changes `debug_mode`.

**Exercise 4:** Build a `Counter` struct that tracks a count. Add methods `increment(&mut self)`, `decrement(&mut self)`, `value(&self) -> i32`, and `reset(&mut self)`. Write a main function that exercises all methods and prints the counter state using Debug formatting.

**Exercise 5:** Create a `TextStats` struct that is constructed from a `&str`. It should store the original text (as a String), word count, character count, and line count. Add a `summary(&self) -> String` method that returns a formatted summary.
