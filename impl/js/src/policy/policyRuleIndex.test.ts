/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { describe, expect, test } from "vitest"

import { createAction } from "../action/index.ts"
import { createSubject } from "../subject/index.ts"
import { Policy } from "./policy.ts"
import type { Meta, PolicyDefinition, RuleTuple } from "./policyDefinition.ts"
import { RuleIndex } from "./ruleIndex.ts"
import type { DISABLED } from "./wildcards.ts"
import { effectiveAnyAction, effectiveAnySubject } from "./wildcards.ts"

const Read = createAction("Read")
const Write = createAction("Write")
const Delete = createAction("Delete")
const Article = createSubject("Article")
const Comment = createSubject("Comment")
const User = createSubject("User")

/** The full-scan matcher `RuleIndex` must agree with. */
function scanMatching(
  rules: RuleTuple[],
  anyAction: string | typeof DISABLED,
  anySubject: string | typeof DISABLED,
  actionName: string,
  subjectName: string,
): RuleTuple[] {
  return rules.filter(([, ruleAction, ruleSubject]) =>
    (ruleAction === actionName || ruleAction === anyAction)
    && (ruleSubject === subjectName || ruleSubject === anySubject))
}

function indexFor(rules: RuleTuple[], meta?: Meta): RuleIndex {
  return new RuleIndex(rules, effectiveAnyAction(meta), effectiveAnySubject(meta))
}

describe("Policy: rule lookup by action/subject pair", () => {
  test("a wildcard rule declared between two exact rules stays between them", () => {
    const policy = Policy.from({
      version: "0.1",
      rules: [
        ["allow", "Read", "Article"],
        ["deny", "_ANY_", "Article"],
        ["allow", "Write", "Article"],
      ],
    })

    expect(policy.can(Read, Article)).toBe(false)
    expect(policy.can(Write, Article)).toBe(true)
    expect(policy.can(Delete, Article)).toBe(false)
  })

  test("action-wildcard, subject-wildcard and double-wildcard rules interleave by declaration order", () => {
    const definition: PolicyDefinition = {
      version: "0.1",
      rules: [
        ["allow", "_ANY_", "_ANY_"],
        ["deny", "Read", "_ANY_"],
        ["allow", "_ANY_", "Comment"],
        ["deny", "Write", "Comment"],
        ["allow", "Read", "User"],
      ],
    }
    const policy = Policy.from(definition)

    expect(policy.can(Read, Article)).toBe(false)
    expect(policy.can(Read, Comment)).toBe(true)
    expect(policy.can(Read, User)).toBe(true)
    expect(policy.can(Write, Comment)).toBe(false)
    expect(policy.can(Write, User)).toBe(true)
    expect(policy.can(Delete, Article)).toBe(true)
    expect(policy.getCondition(Read, Comment)).toEqual({ $always: true })
  })

  test("a pair no rule covers is denied, whether or not each name appears elsewhere", () => {
    const policy = Policy.from({
      version: "0.1",
      rules: [
        ["allow", "Read", "Article"],
        ["allow", "Write", "Comment"],
      ],
    })

    expect(policy.can(Read, Comment)).toBe(false)
    expect(policy.can(Delete, User)).toBe(false)
    expect(policy.getCondition(Read, Comment)).toEqual({ $never: true })
    expect(() => policy.require(Write, Article)).toThrow()
  })

  test("with both wildcards disabled, the literal _ANY_ token is an ordinary name", () => {
    const policy = Policy.from({
      version: "0.1",
      meta: { anyAction: null, anySubject: false },
      rules: [
        ["allow", "_ANY_", "Article"],
        ["allow", "Read", "_ANY_"],
      ],
    })

    expect(policy.can(Read, Article)).toBe(false)
    expect(policy.can(createAction("_ANY_"), Article)).toBe(true)
    expect(policy.can(Read, createSubject("_ANY_"))).toBe(true)
  })

  test("a custom wildcard token matches every name, and the default token then has no special meaning", () => {
    const policy = Policy.from({
      version: "0.1",
      meta: { anyAction: "*" },
      rules: [
        ["allow", "*", "Article"],
        ["deny", "_ANY_", "Article"],
      ],
    })

    expect(policy.can(Read, Article)).toBe(true)
    expect(policy.can(createAction("_ANY_"), Article)).toBe(false)
  })

  test("querying with the wildcard token itself matches only the wildcard rules", () => {
    const policy = Policy.from({
      version: "0.1",
      rules: [
        ["allow", "_ANY_", "Article"],
        ["deny", "Read", "Article"],
      ],
    })

    expect(policy.can(createAction("_ANY_"), Article)).toBe(true)
    expect(policy.can(Read, Article)).toBe(false)
  })

  test("repeated checks of the same pair keep returning the same result", () => {
    const policy = Policy.from({
      version: "0.1",
      rules: [
        ["allow", "Read", "Article"],
        ["deny", "Read", "Article", { status: "draft" }],
      ],
    })
    const article = createSubject<{ status: string }>("Article")

    expect(policy.can(Read, article.wrap({ status: "draft" }))).toBe(false)
    expect(policy.can(Read, article.wrap({ status: "published" }))).toBe(true)
    expect(policy.can(Read, article.wrap({ status: "draft" }))).toBe(false)
  })

  test("def() still returns the rules in declaration order", () => {
    const rules: RuleTuple[] = [
      ["allow", "Read", "Article"],
      ["deny", "_ANY_", "_ANY_"],
      ["allow", "Write", "Article"],
      ["deny", "Read", "Article"],
    ]

    expect(Policy.from({ version: "0.1", rules }).def().rules).toEqual(rules)
  })
})

describe("RuleIndex: agrees with a full scan of the rules", () => {
  const rules: RuleTuple[] = [
    ["allow", "Read", "Article"],
    ["deny", "_ANY_", "Article"],
    ["allow", "*", "*"],
    ["allow", "Write", "_ANY_"],
    ["deny", "Read", "Article", { status: "draft" }],
    ["allow", "_ANY_", "_ANY_"],
    ["deny", "Write", "*"],
    ["allow", "*", "Comment"],
    ["deny", "Delete", "Comment"],
    ["allow", "Read", "Article"],
  ]
  const names = ["Read", "Write", "Delete", "Unknown", "_ANY_", "*"]
  const subjects = ["Article", "Comment", "User", "_ANY_", "*"]
  const metas: (Meta | undefined)[] = [
    undefined,
    { anyAction: "*", anySubject: "*" },
    { anyAction: null },
    { anySubject: false },
    { anyAction: null, anySubject: null },
    { anyAction: "*" },
  ]

  test.each(metas)("meta %j", (meta) => {
    const index = indexFor(rules, meta)
    const anyAction = effectiveAnyAction(meta)
    const anySubject = effectiveAnySubject(meta)

    for (const action of names) {
      for (const subject of subjects) {
        const expected = scanMatching(rules, anyAction, anySubject, action, subject)
        // Twice, so the cached lookup is checked as well as the first one.
        expect(index.matching(action, subject)).toEqual(expected)
        expect(index.matching(action, subject)).toEqual(expected)
      }
    }
  })

  test("an empty rule list matches nothing", () => {
    expect(indexFor([]).matching("Read", "Article")).toEqual([])
  })
})
