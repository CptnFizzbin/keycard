---
"@cptn-fizzbin/keycard-java-core": minor
---

Add `Policy.getCondition(action, subject)`, matching the JS implementation: it returns the single `Condition` a subject instance's claims must satisfy for the action to be allowed. Matching rules are combined with `$or`/`$and`/`$not` so the last matching rule still wins: evaluating the result against `claims` gives the same answer as `can(action, subject.wrap(claims))`. `{ $always: true }` means always allowed and `{ $never: true }` never allowed. Also adds `Condition.of(Map)` to wrap a raw condition object, and `CombineConditions` (`allOf`/`anyOf`/`negate`), which fold the `$always`/`$never` constants away.
