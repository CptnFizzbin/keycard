---
"@cptn-fizzbin/keycard-js-core": patch
---

Performance: a `Policy` now indexes its rules by action/subject pair when it's constructed, so `can`, `cannot`, `require` and `getCondition` only consider the rules that can match the queried pair instead of scanning every rule on each check. Results are unchanged: the last matching rule, wildcard rules included, still wins.
