---
"@cptn-fizzbin/keycard-java-core": patch
---

`Policy` indexes its rules by (action, subject) pair when it is constructed, so
`can`/`cannot`/`require` scan only the rules that match the queried pair instead
of every rule. Evaluation results are unchanged: the last-declared matching rule
(exact or wildcard) still decides, and `getDefinition()` keeps the rules in
declaration order.
