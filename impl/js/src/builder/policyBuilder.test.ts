/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { describe, expect, test } from "vitest"

import { PolicyBuilder } from "./policyBuilder.ts"
import { createAction } from "../action/index.ts"
import { createOperator } from "../conditions/index.ts"
import { PolicyArgumentError } from "../errors/index.ts"
import { Policy } from "../policy/index.ts"
import { createSubject } from "../subject/index.ts"

describe("PolicyBuilder: meta.actions/subjects/operators are derived from usage", () => {
  test("buildDef() derives actions/subjects/operators from what was actually used", () => {
    const article = createSubject("Article")
    const user = createSubject("User")
    const read = createAction("Read")
    const update = createAction("Update")
    const hasRole = createOperator("$hasRole", () => true)

    const def = new PolicyBuilder({ operators: [hasRole] }).allow(read, article)
      .allow(update, user, { $hasRole: "admin" })
      .buildDef()

    expect(def.meta?.actions).toEqual(["Read", "Update"])
    expect(def.meta?.subjects).toEqual(["Article", "User"])
    expect(def.meta?.operators).toEqual(["$hasRole"])
  })

  test("leaves the wildcard tokens undeclared by default", () => {
    const def = new PolicyBuilder().allow(createAction("Read"), createSubject("Article")).buildDef()

    // Undeclared, not disabled - an explicit null would turn the wildcard off.
    expect(def.meta?.anyAction).toBeUndefined()
    expect(def.meta?.anySubject).toBeUndefined()
  })

  test("the config constructor declares just the tokens requested", () => {
    const policy = new PolicyBuilder({ anyAction: "*", anySubject: null })
      .allow(createAction("*"), createSubject("Article"))
      .allow(createAction("Read"), createSubject("*"))
      .build()

    expect(policy.can(createAction("AnythingGoes"), createSubject("Article"))).toBe(true)

    // The subject wildcard is disabled (null): a rule's literal "*"
    // subject only matches an incoming subject also literally named "*".
    expect(policy.can(createAction("Read"), createSubject("AnySubjectName"))).toBe(false)
    expect(policy.can(createAction("Read"), createSubject("*"))).toBe(true)
  })

  // Spec: https://keycard.cptnfizzbin.dev/spec/v0#rules
  test("still catches a both-sides-wildcarded conditional rule at addRule time with the config constructor", () => {
    expect(() =>
      new PolicyBuilder({ anyAction: "*", anySubject: "*" })
        // @ts-expect-error -- specifically testing an invalid type
        .allow(createAction("*"), createSubject("*"), { owner_id: 1 }),
    ).toThrow(PolicyArgumentError)
  })

  test("accepts an Action/Subject (not just a bare string) for the wildcard options", () => {
    const anyAction = createAction("*")
    const anySubject = createSubject("*")

    const policy = new PolicyBuilder({ anyAction, anySubject }).allow(createAction("*"), createSubject("*")).build()

    expect(policy.can(createAction("Anything"), createSubject("Anything"))).toBe(true)
  })

  test("accepts a dynamic Action/Subject registered in the catalogs as the wildcard, named by its catalog key", () => {
    const Action = { ANY: createAction(), Create: createAction() }
    const Subject = { ANY: createSubject(), Skill: createSubject<{ id: string }>() }
    const config = { actions: Action, subjects: Subject, anyAction: Action.ANY, anySubject: Subject.ANY }

    const builder = new PolicyBuilder(config).allow(Action.ANY, Subject.ANY)
    const def = builder.buildDef()
    const policy = builder.build()

    expect(def.meta?.anyAction).toBe("ANY")
    expect(def.meta?.anySubject).toBe("ANY")
    expect(policy.can(Action.Create, Subject.Skill)).toBe(true)
    expect(policy.can(Action.Create, Subject.Skill.wrap({ id: "1" }))).toBe(true)
    expect(policy.can(Action.ANY, Subject.ANY)).toBe(true)
  })

  test("rejects a dynamic Action/Subject wildcard that isn't registered in the catalogs", () => {
    expect(() => new PolicyBuilder({ anyAction: createAction() })).toThrow(PolicyArgumentError)
    expect(() => new PolicyBuilder({ anySubject: createSubject() })).toThrow(PolicyArgumentError)
  })

  test("KeycardConfig.actions/subjects are folded into meta.actions/meta.subjects alongside what usage derives", () => {
    const def = new PolicyBuilder({
      actions: { Delete: createAction("Delete") },
      subjects: { Comment: createSubject("Comment") },
    })
      .allow(createAction("Read"), createSubject("Article"))
      .buildDef()

    expect(def.meta?.actions).toHaveLength(2)
    expect(def.meta?.actions).toEqual(expect.arrayContaining(["Read", "Delete"]))
    expect(def.meta?.subjects).toHaveLength(2)
    expect(def.meta?.subjects).toEqual(expect.arrayContaining(["Article", "Comment"]))
  })

  test(
    "KeycardConfig.operators accepts an OperatorCatalog (bare resolver functions) as well as an AnyOperator[]", () => {
      const article = createSubject<{ id: number }>("Article")

      const policy = new PolicyBuilder({ operators: { $hasRole: () => true } })
        .allow(createAction("Read"), article, { $hasRole: "admin" })
        .build()

      expect(policy.can(createAction("Read"), article.wrap({ id: 1 }))).toBe(true)
    })
})

describe("PolicyBuilder: dynamic (no-name) Action/Subject resolved via a KeycardConfig catalog", () => {
  test("a keyed catalog's key - not the dynamic def's random id - is what gets serialized", () => {
    const create = createAction()
    const article = createSubject()

    const def = new PolicyBuilder({ actions: { create }, subjects: { article } }).allow(create, article).buildDef()

    expect(def.rules).toEqual([["allow", "create", "article"]])
    expect(def.meta?.actions).toEqual(["create"])
    expect(def.meta?.subjects).toEqual(["article"])
  })

  test("allow() throws PolicyArgumentError for a dynamic Action never registered in the catalog", () => {
    const create = createAction()
    const article = createSubject("Article")

    expect(() =>
      new PolicyBuilder({ actions: { update: createAction() } }).allow(create, article),
    ).toThrow(PolicyArgumentError)
  })

  test("allow() throws PolicyArgumentError for a dynamic Subject never registered in the catalog", () => {
    const read = createAction("Read")
    const article = createSubject()

    expect(() => new PolicyBuilder().allow(read, article)).toThrow(PolicyArgumentError)
  })

  test("registering the same dynamic Action under two different catalog keys throws at construction", () => {
    const create = createAction()

    expect(() => new PolicyBuilder({ actions: { create, submit: create } })).toThrow(PolicyArgumentError)
  })

  test("an explicitly-named Action/Subject in a keyed catalog keeps its own name over its catalog key", () => {
    const Actions = { Foobar: createAction("fizzbuzz") }
    const Subjects = { Post: createSubject("Article") }

    const def = new PolicyBuilder({ actions: Actions, subjects: Subjects })
      .allow(Actions.Foobar, Subjects.Post)
      .buildDef()

    expect(def.rules).toEqual([["allow", "fizzbuzz", "Article"]])
    expect(def.meta?.actions).toEqual(["fizzbuzz"])
    expect(def.meta?.subjects).toEqual(["Article"])
  })
})

describe("PolicyBuilder: emitMeta", () => {
  test(
    "defaults to true - meta.actions/subjects/operators are emitted, and catalog/registration errors are eager", () => {
      const def = new PolicyBuilder().allow(createAction("Read"), createSubject("Article")).buildDef()

      expect(def.meta?.actions).toEqual(["Read"])
      expect(def.meta?.subjects).toEqual(["Article"])

      expect(() => new PolicyBuilder().allow(createAction(), createSubject("Article"))).toThrow(PolicyArgumentError)
    })

  test(
    "false: meta.actions/subjects/operators are omitted, but functional anyAction/anySubject overrides are still emitted",
    () => {
      const def = new PolicyBuilder({ emitMeta: false, anyAction: "*" })
        .allow(createAction("Read"), createSubject("Article"))
        .buildDef()

      expect(def.meta?.actions).toBeUndefined()
      expect(def.meta?.subjects).toBeUndefined()
      expect(def.meta?.operators).toBeUndefined()
      expect(def.meta?.anyAction).toBe("*")
    },
  )

  test("false: a dynamic Action/Subject never registered in any catalog no longer throws at addRule time", () => {
    const create = createAction()
    const article = createSubject()

    expect(() =>
      new PolicyBuilder({ emitMeta: false }).allow(create, article),
    ).not.toThrow()
  })

  test("false: a duplicate catalog key no longer throws at construction", () => {
    const create = createAction()

    expect(() =>
      new PolicyBuilder({ emitMeta: false, actions: { create, submit: create } }),
    ).not.toThrow()
  })
})

describe("PolicyBuilder: output isolation", () => {
  const Read = createAction("Read")
  const Article = createSubject<{ owner_id: number }>("Article")

  test("rules added after build() don't change the already-built Policy", () => {
    const builder = new PolicyBuilder().allow(Read, Article)
    const policy = builder.build()

    builder.deny(Read, Article)

    expect(policy.can(Read, Article)).toBe(true)
    expect(builder.build().can(Read, Article)).toBe(false)
  })

  test("rules added after buildDef() don't change the already-returned definition", () => {
    const builder = new PolicyBuilder().allow(Read, Article)
    const def = builder.buildDef()

    builder.deny(Read, Article)

    expect(def.rules).toHaveLength(1)
  })

  test("rules added after buildDef() don't change a Policy constructed from that definition", () => {
    const builder = new PolicyBuilder().allow(Read, Article)
    const policy = new Policy(builder.buildDef())

    builder.deny(Read, Article)

    expect(policy.can(Read, Article)).toBe(true)
  })

  test("mutating a buildDef() result doesn't change the builder", () => {
    const builder = new PolicyBuilder().allow(Read, Article, { owner_id: 1 })

    const def = builder.buildDef()
    def.rules.push(["deny", "Read", "Article"])
    ;(def.rules[0][3] as Record<string, unknown>).owner_id = 2

    expect(builder.buildDef().rules).toEqual([["allow", "Read", "Article", { owner_id: 1 }]])
  })

  test("anyAction/anySubject: false disables the wildcard and is emitted as-is", () => {
    const def = new PolicyBuilder({ anyAction: false, anySubject: false }).buildDef()

    expect(def.meta).toMatchObject({ anyAction: false, anySubject: false })
  })

  test("rejects a custom operator whose name isn't $-prefixed", () => {
    expect(() => new PolicyBuilder({ operators: { hasRole: () => true } as never })).toThrow(PolicyArgumentError)
  })
})

describe("PolicyBuilder: methods are bound", () => {
  test("allow, deny, and build work when destructured", () => {
    const doc = createSubject("Doc")
    const read = createAction("Read")
    const write = createAction("Write")

    const { allow, deny, build } = new PolicyBuilder()
    allow(read, doc)
    deny(write, doc)
    const policy = build()

    expect(policy.can(read, doc)).toBe(true)
    expect(policy.can(write, doc)).toBe(false)
  })
})
