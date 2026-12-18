---
"@cptn-fizzbin/keycard-js-core": patch
"@cptn-fizzbin/keycard-java-core": patch
---

A nameless `createAction()`/`createSubject()` (Java: `new Action()`/`new Subject<>()`) configured as `anyAction`/`anySubject` now works as a wildcard: its token is its catalog key, so `allow(Action.ANY, Subject.ANY)` matches every action and subject. A nameless wildcard that isn't registered in the config's catalogs is rejected with a `PolicyArgumentError`/`PolicyArgumentException` when the `PolicyBuilder` is constructed (and, in JS, the `Policy`).
