---
"@cptn-fizzbin/keycard-js-core": patch
"@cptn-fizzbin/keycard-java-core": patch
---

An Action or Subject created with an explicit name now always serializes as that name, even when registered in a `KeycardConfig` catalog under a different key: `{ Foobar: createAction("fizzbuzz") }` is the action `"fizzbuzz"`, not `"Foobar"`. Catalog keys still name dynamic (no-name) Actions and Subjects.
