# KeyCard - Java

Cross-language access control library inspired by CASL.js. Provides type-safe,
composable authorization policies.

## Features

- **Type-safe**: Generics ensure only valid actions and subjects are used
- **Composable**: Build complex policies from simple rules using fluent API
- **Flexible conditions**: Support for comparison, pattern matching, and logical
  operators
- **Cross-platform**: PolicyDefinitions serialize to JSON for cross-language use
- **Zero runtime overhead**: Type safety enforced at compile-time via Java
  generics

## Installation

Add to your `pom.xml`:

```xml

<dependency>
    <groupId>com.cptnfizzbin</groupId>
    <artifactId>keycard</artifactId>
    <version>0.0.4</version>
</dependency>
```

Or with Gradle:

```gradle
implementation 'com.cptnfizzbin:keycard:0.0.4'
```

## Quick Start

```java
import com.cptnfizzbin.keycard.*;

import java.util.List;
import java.util.Map;

class Article {
    public final int id;
    public final int ownerId;

    public Article(int id, int ownerId) {
        this.id = id;
        this.ownerId = ownerId;
    }
}

public class Main {
    public static void main(String[] args) {
        // Define your actions
        Action create = new Action("create");
        Action update = new Action("update");
        Action delete = new Action("delete");

        // Define your subjects
        Subject<Article> article = new Subject<>("article");

        // Bundle the action/subject vocabulary into one KeycardConfig, built
        // once and shared by every PolicyBuilder/Policy instead of kept in
        // sync by hand
        KeycardConfig config = KeycardConfig.builder()
            .actions(List.of(create, update, delete))
            .subjects(List.of(article))
            .build();

        // Build a policy scoped to one user
        int userId = 1;
        Policy policy = new PolicyBuilder(config)
            .allow(create, article)
            .allow(update, article, Map.of("ownerId", userId))
            .build();

        // Check by subject type (no instance)
        if (policy.can(create, article)) {
            System.out.println("✓ Can create articles");
        }

        // Check by subject instance
        Article data = new Article(1, userId);
        Subject<Article> ref = article.wrap(data);

        if (policy.can(update, ref)) {
            System.out.println("✓ Can update own article");
        }

        // Require permission (throws if denied)
        try {
            policy.require(delete, ref);
        } catch (PolicyException e) {
            System.out.println("Access denied: " + e.getMessage());
        }
    }
}
```

## Type Safety

Java's generic type system ensures compile-time verification:

```java
Action create = new Action("create");
Subject<Article> article = new Subject<>("article");

policy.

can(create, article);        // ✓ OK
policy.

can("create",article);      // ✗ Compiler error - action must be an Action
policy.

can(create, "article");      // ✗ Compiler error - subject must be a Subject<?>
```

## Condition Operators

- `$eq` - Equality
- `$gt` - Greater than
- `$gte` - Greater than or equal
- `$lt` - Less than
- `$lte` - Less than or equal
- `$in` - Value in collection
- `$has` - Collection contains value
- `$substr` - Substring pattern match (a small, non-regex pattern language - see
  the spec)
- `$or` - Logical OR
- `$and` - Logical AND
- `$not` - Logical NOT
- `$always` - Always matches (`{ $always: true }`; `true` is the only valid operand)
- `$never` - Never matches (`{ $never: true }`; `true` is the only valid operand)
- `$field` - Explicit field access, for a field whose name itself starts with "$
  "
- Field conditions - Check nested properties

## API

### ActionFactory

Create type-safe actions:

```java
Action create = new Action("create");
```

### SubjectFactory

Create type-safe subjects:

```java
Subject<Article> article = new Subject<>("article");
```

### Subject<T>

A single type covering both a bare subject (no instance) and a wrapped
instance - `getInstance()` is empty until `.wrap()` is called.

- `getName()` - Get subject name
- `getInstance()` - Get the wrapped object, if any, as an `Optional<T>`
- `wrap(T obj)` - Returns a new `Subject<T>` of the same name, with its instance
  set

### PolicyBuilder

Build policies with fluent API:

- `allow(action, subject)` - Allow action
- `allow(action, subject, condition)` - Allow with a condition
- `deny(action, subject)` - Deny action
- `deny(action, subject, condition)` - Deny with a condition
- Each of the above also accepts an `Iterable` of actions in place of one
- `build()` - Create Policy
- `buildDef()` - Create PolicyDefinition

### Policy

Check permissions:

- `can(action, subject)` - Check if action is allowed
- `cannot(action, subject)` - Check negation
- `require(action, subject)` - Require permission (throws on denial)
- `getCondition(action, subject)` - The single condition a subject instance's
  claims must satisfy to be allowed, with the matching rules combined so the
  last one still wins (`{ $always: true }` or `{ $never: true }` when the
  answer doesn't depend on the instance)
- `getDefinition()` - Get underlying definition

### ConditionResolver

Evaluates conditions:

- `evaluate(subject, condition)` - Evaluate a condition

### PolicyDefinition

Serializable policy:

- `version()` - Get the SemVer spec version, e.g. `"0.1"`
- `meta()` - Get the optional `meta` object (wildcard tokens, catalogs,
  application data)
- `rules()` - Get an unmodifiable snapshot of the ordered
  `[effect, action, subject, conditions?]` rules; `rules(list)` replaces
  them with a copy of `list`

### PolicyException

Thrown when permission check fails with `require()`.

## Examples

### Schema-Only Check

```java
// Allow creating any article (no conditions needed)
policy.can(create, article);
```

### Condition-Based Check

```java
// Check if user can update THIS article (with conditions)
Article data = new Article(1, userId);
Subject<Article> ref = article.wrap(data);
policy.

can(update, ref);
```

### Multiple Conditions

```java
new PolicyBuilder(config)
    .

allow(update, article, Map.of(
    "$and", List.of(
          Map.of("ownerId", userId),
            Map.

of("id",Map.of("$ne", 1))
    )
    ))
    .

build();
```

### Custom Error Handling

```java
try{
    policy.require(delete, article);
}catch(
PolicyException e){
    logger.

warn("Access denied: {}",e.getMessage());

sendError(403,"You do not have permission to delete this article");
}
```

## Cross-Language Usage

Policies can be serialized with Gson and shared across languages:

```java
// Build policy in Java
Policy policy = new PolicyBuilder(config)
        .allow(create, article)
        .build();

// Serialize
Gson gson = new Gson();
String json = gson.toJson(policy.getDefinition());

// Can be loaded in JavaScript, Rust, etc.
```

## Building and Testing

Build with Maven:

```bash
mvn clean package
mvn test
```

Run the example:

```bash
mvn exec:java -Dexec.mainClass="com.cptnfizzbin.keycard.Example"
```

## License

Licensed under [MPL 2.0](https://github.com/CptnFizzbin/keycard/blob/main/LICENSE). You can use this library in closed-source products, but if you distribute modified versions of its files, you must make the source of those files available under the MPL. Please consider sending improvements back as a pull request!
