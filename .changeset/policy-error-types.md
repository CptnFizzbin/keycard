---
"@cptn-fizzbin/keycard-js-core": minor
---

Add typed access-denial errors and composite permission checks. `Policy.requireOrForbidden` and `Policy.requireOrNotFound` throw the new `PolicyForbiddenError` / `PolicyNotFoundError`, and `Policy.filterAccessible(action, subject)` returns a claims predicate for `Array.filter`. `requirePermission(policy, check, options?)` (plus `requirePermissionOrForbidden` / `requirePermissionOrNotFound`) and `resolveComplexCheck` evaluate a `ComplexPolicyCheck`: `[action, subject]` tuples, booleans, and `and` / `or` trees of them. Every denial now carries an `errorType` (`PolicyErrorType.Forbidden` / `NotFound`, or a custom string), including `PolicyError`s thrown by `Policy.require`, and `isPolicyError` is exported as a type guard.
