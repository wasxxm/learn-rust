# Lesson 02: Functions and Control Flow

## What you'll learn
- How to write functions in Rust
- Why return values work differently than Python
- The critical difference between expressions and statements
- if/else as expressions (this will blow your mind coming from Python)
- All three loop types and when to use each
- match -- pattern matching that makes switch statements look primitive

---

## Function syntax and parameters

Rust functions use the `fn` keyword and snake_case names. Same naming convention as Python. Functions can be defined before or after `main` -- order does not matter.

Think of a Rust function signature as a contract. It tells you exactly what goes in and exactly what comes out. Every parameter must declare its type. The compiler will not guess.

```rust
fn add(a: i32, b: i32) -> i32 {
    a + b
}

fn greet_person(name: &str, age: u32) {
    println!("{} is {} years old", name, age);
}

fn main() {
    let sum = add(3, 5);
    println!("Sum: {}", sum);

    greet_person("Alice", 30);
}
```

Coming from Python: `def add(a, b)` becomes `fn add(a: i32, b: i32) -> i32`. More typing upfront, but you never get a "TypeError: unsupported operand type" at runtime. The compiler catches it before the program runs.

---

## Return types and the missing semicolon

The `-> Type` after the parameters declares the return type. If a function returns nothing, you omit it (it implicitly returns the unit type `()`).

Here is the wild part: the last expression in a function body IS the return value. No `return` keyword needed. But there is a catch -- you must NOT put a semicolon on that last line.

```rust
fn add(a: i32, b: i32) -> i32 {
    a + b  // no semicolon = this is the return value
}

fn multiply(a: i32, b: i32) -> i32 {
    return a * b; // explicit return also works, but less idiomatic
}
```

Watch what happens if you add a semicolon by accident:

```rust
fn add(a: i32, b: i32) -> i32 {
    a + b;  // semicolon turns this into a statement that returns ()
}
// ERROR: expected `i32`, found `()`
```

That semicolon changed the expression into a statement. Which brings us to the most important concept in this lesson.

---

## Expressions vs Statements -- THE KEY CONCEPT

This is fundamental to understanding Rust. You need to internalize this.

**Expressions** are questions that give you an answer. They evaluate to a value.

**Statements** are commands that do something but give you nothing back.

Analogy: "What is 2 + 2?" is an expression -- it gives you 4. "Sit down." is a statement -- it performs an action but produces no value.

In Python, this distinction is blurry. In Rust, it is everywhere.

**Expressions (produce a value):**
```rust
5                  // a number is an expression
5 + 3              // arithmetic is an expression
x                  // a variable lookup is an expression
add(3, 5)          // a function call is an expression
{ let x = 3; x + 1 }  // a block is an expression!
```

**Statements (no value):**
```rust
let x = 5;        // a let binding is a statement
```

The big consequence: you cannot write `let x = (let y = 5);` because `let y = 5` is a statement that produces no value. In Python you cannot do this either (`x = y = 5` works but for a different reason).

A block `{}` is an expression. Its value is the value of the last expression inside it:

```rust
fn main() {
    let y = {
        let x = 3;
        x + 1  // no semicolon -- this is the value of the block
    };

    println!("y is {}", y); // prints 4
}
```

If the last line inside the block has a semicolon, the block evaluates to `()` (unit/nothing).

---

## if/else as expressions

Because blocks are expressions, and if/else uses blocks, if/else is an expression too. This means you can assign the result of an if/else to a variable.

Coming from Python, this is like the ternary `x = a if condition else b`, but way more powerful because each branch can contain multiple lines.

```rust
fn main() {
    let number = 7;

    // Traditional if/else (like Python)
    if number > 5 {
        println!("big");
    } else {
        println!("small");
    }

    // if/else as an expression (no Python equivalent this clean)
    let size = if number > 5 { "big" } else { "small" };
    println!("The number is {}", size);
}
```

Important rules:
- No parentheses around the condition (unlike C/Java, like Python)
- Both branches must return the same type
- If you use if/else as an expression, you MUST have an else branch

else if works too:

```rust
fn main() {
    let number = 7;
    let category = if number > 100 {
        "huge"
    } else if number > 10 {
        "big"
    } else {
        "small"
    };
    println!("{}", category);
}
```

---

## Loops: loop (infinite loop that can return values)

Rust has three loop types. The first is `loop`, which runs forever until you explicitly break out.

Think of `loop` as a "keep doing this until I say stop" instruction. Like stirring soup -- you stir until you decide it is done, then stop.

```rust
fn main() {
    let mut counter = 0;

    loop {
        counter += 1;
        if counter == 5 {
            break;
        }
    }

    println!("Counter: {}", counter);
}
```

The amazing part -- `loop` can return a value through `break`:

```rust
fn main() {
    let mut counter = 0;

    let result = loop {
        counter += 1;
        if counter == 10 {
            break counter * 2; // return value from loop
        }
    };

    println!("Result: {}", result); // prints 20
}
```

Coming from Python, you cannot do `result = while True: ...` and have it return something. In Rust you can.

---

## Loops: while

Standard conditional loop. Runs while the condition is true.

```rust
fn main() {
    let mut number = 3;

    while number != 0 {
        println!("{}!", number);
        number -= 1;
    }

    println!("LIFTOFF!");
}
```

No surprises here. Works like Python's `while`.

---

## Loops: for

The for loop is for iterating over collections and ranges. You will use this the most.

```rust
fn main() {
    // Range: 0 to 9 (exclusive end, like Python's range(10))
    for i in 0..10 {
        println!("{}", i);
    }

    // Inclusive range: 0 to 10 (like Python's range(11))
    for i in 0..=10 {
        println!("{}", i);
    }

    // Reverse (like Python's reversed(range(1, 4)))
    for i in (1..4).rev() {
        println!("{}", i); // prints 3, 2, 1
    }
}
```

Iterating over an array:

```rust
fn main() {
    let animals = ["cat", "dog", "fish"];

    for animal in animals {
        println!("I have a {}", animal);
    }

    // If you need the index too (like Python's enumerate)
    for (index, animal) in animals.iter().enumerate() {
        println!("{}: {}", index, animal);
    }
}
```

Coming from Python: `for x in list` is almost identical. Rust just checks types at compile time.

---

## match -- pattern matching

`match` is like a switch statement from other languages, but way more powerful. It must be exhaustive -- you must handle every possible case.

Analogy: think of a mail sorting machine. Every letter must go into exactly one slot. You cannot have a letter that does not match any slot -- the machine will not let you start until every possibility is accounted for.

```rust
fn main() {
    let number = 3;

    match number {
        1 => println!("one"),
        2 => println!("two"),
        3 => println!("three"),
        _ => println!("something else"), // _ is the catch-all
    }
}
```

The `_` is a wildcard that matches anything, like Python's `else` in an if chain or `case _` in Python 3.10+ match.

match is an expression too, so you can use it to assign values:

```rust
fn main() {
    let number = 3;

    let word = match number {
        1 => "one",
        2 => "two",
        3 => "three",
        _ => "other",
    };

    println!("{}", word);
}
```

Multiple values in one arm, and ranges:

```rust
fn main() {
    let number = 4;
    let category = match number {
        1 | 2 | 3 => "low",      // multiple values with |
        4 | 5 | 6 => "medium",
        7 | 8 | 9 => "high",
        _ => "out of range",
    };

    let grade = 85;
    let letter = match grade {
        90..=100 => "A",          // ranges with ..=
        80..=89 => "B",
        70..=79 => "C",
        60..=69 => "D",
        _ => "F",
    };
    println!("{} -> {}", category, letter);
}
```

---

## Early return

You can use `return` to exit a function early. This works exactly like Python's `return`.

```rust
fn check_age(age: u32) -> &'static str {
    if age < 18 {
        return "too young";  // early return
    }
    "welcome"  // implicit return (no semicolon)
}

fn main() {
    println!("{}", check_age(15));
    println!("{}", check_age(25));
}
```

Idiomatic Rust prefers the implicit return (last expression without semicolon) over explicit `return` when possible. Use `return` only for early exits.

---

## Common Mistakes

**Adding a semicolon to the return expression.**

```rust
fn double(x: i32) -> i32 {
    x * 2;  // ERROR: expected i32, found ()
}
```

The semicolon turns the expression into a statement. Remove it.

**Non-exhaustive match.**

```rust
fn main() {
    let x: i32 = 5;
    match x {
        1 => println!("one"),
        2 => println!("two"),
        // ERROR: non-exhaustive patterns. i32 has billions of values!
    }
}
```

Fix: add a `_ =>` catch-all arm.

**Mixing types in if/else branches.**

```rust
fn main() {
    let x = 5;
    let y = if x > 3 { 10 } else { "nope" };
    // ERROR: if and else have incompatible types
}
```

Both branches must return the same type.

**Forgetting that if/else without else returns ().** If you write `let y = if x > 3 { 10 };` without an else, the compiler will reject it because the missing else branch would return `()`, which does not match `i32`.

---

## Exercises

**Exercise 1:** Write a function `is_even(n: i32) -> bool` that returns true if n is even. Use it in main to test a few numbers. Do NOT use the `return` keyword -- use the implicit return.

**Exercise 2:** Write a function `fizzbuzz(n: i32) -> String` that returns "Fizz" for multiples of 3, "Buzz" for multiples of 5, "FizzBuzz" for multiples of both, and the number as a string otherwise. Call it in a for loop from 1 to 30.
(Hint: `n.to_string()` converts a number to a String. For match, try matching on a tuple: `match (n % 3 == 0, n % 5 == 0)`. Or use if/else chains.)

**Exercise 3:** Write a `loop` that starts at 1, doubles each iteration, and breaks when the value exceeds 1000. Return the final value from the loop using `break value` and print it.

**Exercise 4:** Write a function `grade(score: u32) -> &'static str` that uses a match expression with ranges to return letter grades. Test it with scores 95, 82, 71, 65, and 40.

**Exercise 5:** What does this code print, and why? Figure it out before running it:
```rust
fn main() {
    let x = {
        let a = 10;
        let b = 20;
        a + b
    };
    println!("{}", x);
}
```
