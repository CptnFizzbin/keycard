---
title: Express
sidebar_label: Express
slug: /express
---

# KeyCard for Express

[Express](https://expressjs.com) middleware for enforcing a KeyCard
[`Policy`](./api-reference.md). Bind a policy source to your application once,
then guard each route with a permission check: a denied check throws a
`PolicyError`, which `keycardErrorHandler` turns into a `403` or `404`.

## Installation

```bash
npm install @cptn-fizzbin/keycard-js-core @cptn-fizzbin/keycard-js-express express
```

Requires `express` 5 as a peer dependency.

## Usage

```typescript
import express from "express"
import { createAction, createSubject, PolicyErrorType } from "@cptn-fizzbin/keycard-js-core"
import type { Policy } from "@cptn-fizzbin/keycard-js-core"
import { createPolicyCheckMiddleware, keycardErrorHandler } from "@cptn-fizzbin/keycard-js-express"

const read = createAction("read")
const remove = createAction("delete")
const Article = createSubject<{ authorId: string }>("article")

type AppPolicy = Policy<typeof read | typeof remove, typeof Article>

// Create the factory once, bound to how your app resolves a policy per request.
const keycard = createPolicyCheckMiddleware<AppPolicy>({
  getPolicy: (req) => getSessionPolicy(req),
})

const app = express()

app.get("/articles", keycard({ require: [read, Article] }), listArticles)

// Derive the check from the request when it depends on the resource.
app.delete(
  "/articles/:id",
  keycard({
    require: async (req) => [remove, Article.wrap(await findArticle(req.params.id))],
    errorType: PolicyErrorType.NotFound,
  }),
  deleteArticle,
)

// Register after the routes: maps denials to 403 / 404 and forwards everything else.
app.use(keycardErrorHandler())
```

## API

### `createPolicyCheckMiddleware(factoryOptions)`

Returns a middleware factory bound to a single policy source. `getPolicy` is
called on every request and may be async - useful for loading the policy from
a session store or a JWT.

| Option      | Type                                        | Description                                         |
|-------------|---------------------------------------------|-----------------------------------------------------|
| `getPolicy` | `(req, res) => TPolicy \| Promise<TPolicy>` | Resolves the active policy for the current request. |

Calling the factory with per-route options returns an Express `RequestHandler`
that throws a `PolicyError` when the check fails, exactly as core's
`requirePermission` does:

| Option         | Type                                                     | Description                                                                                                                                 |
|----------------|----------------------------------------------------------|---------------------------------------------------------------------------------------------------------------------------------------------|
| `require`      | `ComplexPolicyCheck \| (req, res) => ComplexPolicyCheck` | Required. The check that must pass: an `[action, subject]` tuple, an `{ or: [...] }` / `{ and: [...] }` tree, or a function returning one. |
| `errorType`    | `PolicyErrorType \| string`                              | The `errorType` of the thrown error. Defaults to `Forbidden`.                                                                               |
| `errorMessage` | `string`                                                 | The message of the thrown error. Defaults to `"Permission denied"`.                                                                         |

Errors thrown by `getPolicy` or a `require` function propagate unchanged.

### `keycardErrorHandler({ onForbidden?, onNotFound? })`

An Express error handler for access denials: a `PolicyError` whose `errorType`
is `NotFound` gets a `404`, one with any other `errorType` a `403`, both with
an `{ error: message }` body. Every other error - including a `PolicyError`
with no `errorType`, which isn't an access denial - is forwarded with
`next(err)`.

Each callback has the signature `(err, req, res, next)` and replaces the
default response:

```typescript
app.use(keycardErrorHandler({
  onForbidden: (err, req, res) => {
    res.status(403).send("Nope")
  },
}))
```
