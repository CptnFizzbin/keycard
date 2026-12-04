# @ot-engtools/keycard-express

Express middleware integration for [
`@ot-engtools/keycard`](../keycard/README.md).
Binds a policy source to an Express application once, then produces per-route
`RequestHandler`s that evaluate typed permission checks and throw a
`PolicyError`
on denial.

---

## Installation

```bash
yarn add @ot-engtools/keycard-express @ot-engtools/keycard
```

Requires `express >= 5.0.0` as a peer dependency.

---

## Quick start

```ts
import { createPolicyCheckMiddleware } from '@ot-engtools/keycard-express';
import { PolicyErrorType } from '@ot-engtools/keycard';
import { getSessionPolicy } from './auth.ts';
import type { AppPolicy } from './policy.ts';

// Create the factory once, bound to how your app resolves a policy per request.
const keycard = createPolicyCheckMiddleware<AppPolicy>({
  getPolicy: (req, res) => getSessionPolicy(req),
});

// Apply per route.
router.get(
  '/merge-requests/:id',
  keycard({
    require: ['read', MergeRequest],
    errorType: PolicyErrorType.Forbidden,
  }),
  getMergeRequestHandler,
);
```

---

## API

### `createPolicyCheckMiddleware(factoryOptions)`

Creates a reusable middleware factory bound to a single policy source. The
`getPolicy` function is called on every request and may be async — useful for
loading the policy from a session store or JWT.

#### `KeycardMiddlewareFactoryOptions`

| Property    | Type                                        | Description                                         |
|-------------|---------------------------------------------|-----------------------------------------------------|
| `getPolicy` | `(req, res) => TPolicy \| Promise<TPolicy>` | Resolves the active policy for the current request. |

---

### Returned factory: `keycard(options)`

Returns an Express `RequestHandler`. If the check fails, a `PolicyError` is
thrown so that a central error handler can convert it into the appropriate HTTP
response (e.g. 403 / 404).

#### `KeycardMiddlewareOptions`

| Property       | Type                                                     | Required | Description                                                                                                                                                                    |
|----------------|----------------------------------------------------------|----------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `require`      | `ComplexPolicyCheck \| (req, res) => ComplexPolicyCheck` | ✅        | The check that must pass. May be a static `[action, subject]` tuple, an `{ or: [...] }` / `{ and: [...] }` composition, or a function that derives the check from the request. |
| `errorType`    | `PolicyErrorType \| string`                              | —        | The error type attached to the thrown `PolicyError` on denial. Defaults to `"Forbidden"`.                                                                                      |
| `errorMessage` | `string`                                                 | —        | Human-readable denial message. Defaults to `"Permission denied"`.                                                                                                              |

---

## Dynamic checks

When the required permission depends on route parameters or request body fields,
pass a function for `require`:

```ts
router.delete(
  '/merge-requests/:id',
  keycard({
    require: async(req) => {
      const mr = await MergeRequestRepo.findById(req.params.id);
      return ['delete', MergeRequest.wrap(mr)];
    },
    errorType: PolicyErrorType.Forbidden,
  }),
  deleteMergeRequestHandler,
);
```

---

## Error handling

`keycardErrorHandler({ onForbidden?, onNotFound? })` is a ready-made error
handler: it responds `404` for `PolicyError`s with `errorType` `NotFound`, `403`
for other `PolicyError`s (both as `{ error: message }`), and forwards every other
error with `next(err)`. It recognises both v0 (`@ot-engtools/keycard`) and v1
(`@ot-engtools/keycard/v1`) `PolicyError`s; a v1 error without an `errorType`
is not an access denial and is forwarded. Each callback has the signature
`(err, req, res, next)` and overrides the default response.

```ts
app.use(keycardErrorHandler({
  onForbidden: (err, req, res) => { res.status(403).send('Nope'); },
}));
```

Or write your own:

`PolicyError` carries `errorType`, `action`, `subject`, and `check` properties.
Register an Express error handler to map it to an HTTP response:

```ts
import { isPolicyError, PolicyErrorType } from '@ot-engtools/keycard';

app.use((err, req, res, next) => {
  if (isPolicyError(err)) {
    const status = err.errorType === PolicyErrorType.NotFound ? 404 : 403;
    return res.status(status).json({ error: err.message });
  }
  next(err);
});
```

