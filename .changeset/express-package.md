---
"@cptn-fizzbin/keycard-js-express": minor
---

New package: `@cptn-fizzbin/keycard-js-express` enforces a KeyCard policy on Express routes. `createPolicyCheckMiddleware({ getPolicy })` returns a factory whose per-route `RequestHandler` throws a `PolicyError` when its `require` check (static, or derived from the request) fails, and `keycardErrorHandler({ onForbidden?, onNotFound? })` turns those denials into `403` / `404` responses.
