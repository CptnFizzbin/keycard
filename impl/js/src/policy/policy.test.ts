/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import semver from "semver"
import { describe, expect, test, vi } from "vitest"

import { Policy } from "./policy.ts"
import { createAction } from "../action/index.ts"
import { createOperator } from "../conditions/index.ts"
import {
  PolicyError,
  PolicyForbiddenError,
  PolicyLoadException,
  PolicyNotFoundError,
  PolicyVersionException,
} from "../errors/index.ts"
import { createSubject } from "../subject/index.ts"
import { KEYCARD_POLICY_VERSION } from "../version.ts"

const Delete = createAction("Delete")
const Read = createAction("Read")

describe("Policy: last-rule-wins evaluation", () => {
  test("a later-declared deny rule overrides an earlier allow for the same action/subject", () => {
    const policy = Policy.from({
      version: "0.1",
      rules: [
        ["allow", "Delete", "Article"],
        ["deny", "Delete", "Article"],
      ],
    })

    const article = createSubject("Article")

    expect(policy.can(Delete, article)).toBe(false)
    expect(policy.cannot(Delete, article)).toBe(true)
  })

  test("a conditional deny rule only overrides allow when its condition matches", () => {
    const policy = Policy.from({
      version: "0.1",
      rules: [
        ["allow", "Delete", "Article"],
        ["deny", "Delete", "Article", { status: "archived" }],
      ],
    })

    const article = createSubject<{ status: string }>("Article")
    const archived = article.wrap({ status: "archived" })
    const published = article.wrap({ status: "published" })

    expect(policy.can(Delete, archived)).toBe(false)
    expect(policy.can(Delete, published)).toBe(true)
  })

  test("a later allow reopens what an earlier deny closed", () => {
    const policy = Policy.from({
      version: "0.1",
      rules: [
        ["deny", "Delete", "User"],
        ["allow", "Delete", "User"],
      ],
    })

    expect(policy.can(Delete, createSubject("User"))).toBe(true)
  })

  // Spec: https://keycard.cptnfizzbin.dev/spec/v0#can--cannot--require
  test("an empty rule list denies everything", () => {
    const policy = Policy.from({ version: "0.1", rules: [] })

    expect(policy.can(Read, createSubject("Article"))).toBe(false)
  })
})

describe("Policy: construction-time validation", () => {
  const { major, minor, patch } = semver.parse(semver.coerce(KEYCARD_POLICY_VERSION))!

  test("throws PolicyVersionException for an unsupported MAJOR version", () => {
    const nextMajor = [major + 1, 0, 0].join(".")
    expect(() => Policy.from({ version: nextMajor, rules: [] })).toThrow(PolicyVersionException)
  })

  test("throws PolicyVersionException for a MINOR newer than what's supported", () => {
    const nextMinor = [major, minor + 1, 0].join(".")
    expect(() => Policy.from({ version: nextMinor, rules: [] })).toThrow(PolicyVersionException)
  })

  test("ignores PATCH when deciding compatibility", () => {
    const nextPatch = [major, minor, patch + 1].join(".")
    expect(() => Policy.from({ version: nextPatch, rules: [] })).not.toThrow()
  })

  // Spec: https://keycard.cptnfizzbin.dev/spec/v0#rules
  test("throws PolicyLoadException for a malformed rule tuple", () => {
    expect(() =>
      // @ts-expect-error -- explicitly testing invalid types
      Policy.from({ version: "0.1", rules: [["allow", "Read"]] }),
    ).toThrow(PolicyLoadException)
  })

  // Spec: https://keycard.cptnfizzbin.dev/spec/v0#rules
  test("throws PolicyLoadException for an effect that isn't allow/deny", () => {
    expect(() =>
      // @ts-expect-error -- explicitly testing invalid types
      Policy.from({ version: "0.1", rules: [["maybe", "Read", "Article"]] }),
    ).toThrow(PolicyLoadException)
  })

  // Spec: https://keycard.cptnfizzbin.dev/spec/v0#rules
  test("throws PolicyLoadException for a rule wildcarded on both sides carrying a condition", () => {
    expect(() =>
      Policy.from({
        version: "0.1",
        rules: [["allow", "_ANY_", "_ANY_", { owner_id: 1 }]],
      }),
    ).toThrow(PolicyLoadException)
  })

  // Spec: https://keycard.cptnfizzbin.dev/spec/v0#metaactions--metasubjects
  test("throws PolicyLoadException when a rule's action isn't covered by a declared meta.actions catalog", () => {
    expect(() =>
      Policy.from({
        version: "0.1",
        meta: { actions: ["Read"] },
        rules: [["allow", "Write", "Article"]],
      }),
    ).toThrow(PolicyLoadException)
  })

  // Spec: https://keycard.cptnfizzbin.dev/spec/v0#metaoperators
  test("throws PolicyLoadException when a rule uses a custom operator outside a declared meta.operators catalog", () => {
    expect(() =>
      Policy.from({
        version: "0.1",
        meta: { operators: ["$hasRole"] },
        rules: [["allow", "Read", "Article", { $isAdmin: true }]],
      }),
    ).toThrow(PolicyLoadException)
  })

  test("throws PolicyLoadException when a custom operator collides with a builtin", () => {
    expect(() =>
      Policy.from(
        { version: "0.1", rules: [] },
        {
          operators: [
            createOperator("$eq", () => true),
          ],
        },
      ),
    ).toThrow(PolicyLoadException)
  })

  test("throws PolicyLoadException when two custom operators collide with each other", () => {
    expect(() =>
      Policy.from(
        { version: "0.1", rules: [] },
        {
          operators: [
            createOperator("$hasRole", () => true),
            createOperator("$hasRole", () => false),
          ],
        },
      ),
    ).toThrow(PolicyLoadException)
  })

  // Spec: https://keycard.cptnfizzbin.dev/spec/v0#metaoperators

  test("throws PolicyLoadException when meta.operators declares a name nothing is registered for", () => {
    // Throws even though no rule uses $hasRole: every meta.operators entry must be registered.
    expect(() =>
      Policy.from({
        version: "0.1",
        meta: { operators: ["$hasRole"] },
        rules: [],
      }),
    ).toThrow(PolicyLoadException)
  })

  // Spec: https://keycard.cptnfizzbin.dev/spec/v0#metaoperators
  test("meta.operators MUST NOT name a built-in operator", () => {
    expect(() =>
      Policy.from({ version: "0.1", meta: { operators: ["$eq"] }, rules: [] }),
    ).toThrow(PolicyLoadException)
  })

  test("meta.operators is satisfied by a registered custom operator", () => {
    expect(() =>
      Policy.from(
        { version: "0.1", meta: { operators: ["$hasRole"] }, rules: [] },
        {
          operators: [
            createOperator("$hasRole", () => true),
          ],
        },
      ),
    ).not.toThrow()
  })
})

describe("Policy: dynamic (no-name) Action/Subject resolved via a KeycardConfig catalog", () => {
  test("a dynamic def resolves via its catalog key to match a rule written against that key", () => {
    const create = createAction()
    const article = createSubject()

    const policy = Policy.from(
      { version: "0.1", rules: [["allow", "create", "article"]] },
      { actions: { create }, subjects: { article } },
    )

    expect(policy.can(create, article)).toBe(true)
  })

  test("an explicitly-named Action in a keyed catalog matches a rule written against its own name, not its key", () => {
    const Actions = { Foobar: createAction("fizzbuzz") }
    const article = createSubject("Article")

    const policy = Policy.from(
      { version: "0.1", rules: [["allow", "fizzbuzz", "Article"]] },
      { actions: Actions },
    )

    expect(policy.can(Actions.Foobar, article)).toBe(true)
  })

  // Spec: https://keycard.cptnfizzbin.dev/spec/v0#metaactions--metasubjects
  test("catalog coverage is still enforced using catalog-resolved names", () => {
    expect(() =>
      Policy.from(
        { version: "0.1", rules: [["allow", "write", "article"]] },
        { actions: { read: createAction() } },
      ),
    ).toThrow(PolicyLoadException)
  })

  test("an unregistered dynamic Action passed to .can() warns once (deduped) via config.logger and denies", () => {
    const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() }
    const ghost = createAction()
    const article = createSubject("Article")

    const policy = Policy.from(
      { version: "0.1", rules: [["allow", "Read", "Article"]] },
      { logger },
    )

    expect(policy.can(ghost, article)).toBe(false)
    expect(policy.can(ghost, article)).toBe(false)
    expect(logger.warn).toHaveBeenCalledTimes(1)
  })

  test("an unregistered dynamic def still falls through to a matching wildcard rule", () => {
    const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() }
    const ghost = createAction()

    const policy = Policy.from(
      { version: "0.1", meta: { anyAction: "_ANY_" }, rules: [["allow", "_ANY_", "Article"]] },
      { logger },
    )

    expect(policy.can(ghost, createSubject("Article"))).toBe(true)
  })

  test("omitting config.logger falls back to the module-level logger without throwing", () => {
    const ghost = createAction()
    const policy = Policy.from({ version: "0.1", rules: [] })

    expect(() => policy.can(ghost, createSubject("Article"))).not.toThrow()
  })
})

describe("Policy: require() error message", () => {
  test("names the action and subject", () => {
    const policy = Policy.from({ version: "0.1", rules: [] })

    expect(() => policy.require(Delete, createSubject("Article"))).toThrow(PolicyError)
    expect(() => policy.require(Delete, createSubject("Article"))).toThrow(
      "\"Delete\" is not allowed on this \"Article\"",
    )
  })
})

describe("Policy: requireOrForbidden() / requireOrNotFound()", () => {
  const article = createSubject("Article")
  const denied = Policy.from({ version: "0.1", rules: [] })
  const allowed = Policy.from({ version: "0.1", rules: [["allow", "Read", "Article"]] })

  test("throw nothing when allowed", () => {
    expect(() => allowed.requireOrForbidden(Read, article)).not.toThrow()
    expect(() => allowed.requireOrNotFound(Read, article)).not.toThrow()
  })

  test("requireOrForbidden throws a PolicyForbiddenError, a PolicyError", () => {
    expect(() => denied.requireOrForbidden(Read, article)).toThrow(PolicyForbiddenError)
    expect(() => denied.requireOrForbidden(Read, article)).toThrow(PolicyError)
    expect(() => denied.requireOrForbidden(Read, article)).toThrow("\"Read\" is not allowed on this \"Article\"")
  })

  test("requireOrNotFound throws a PolicyNotFoundError with a not-found message", () => {
    expect(() => denied.requireOrNotFound(Read, article)).toThrow(PolicyNotFoundError)
    expect(() => denied.requireOrNotFound(Read, article)).toThrow("Article not found")
  })

  test("errorMessage overrides the default message", () => {
    expect(() => denied.requireOrForbidden(Read, article, { errorMessage: "nope" })).toThrow("nope")
    expect(() => denied.requireOrNotFound(Read, article, { errorMessage: "gone" })).toThrow("gone")
  })
})

describe("Policy: KeycardConfig.operators accepts an OperatorCatalog", () => {
  test("a bare { $name: resolver } map is normalized the same as createOperator()", () => {
    const article = createSubject<{ id: number }>("Article")

    const policy = Policy.from(
      { version: "0.1", rules: [["allow", "Read", "Article", { $hasRole: "admin" }]] },
      { operators: { $hasRole: () => true } },
    )

    expect(policy.can(Read, article.wrap({ id: 1 }))).toBe(true)
  })
})

describe("Policy: emitMeta", () => {
  test("false: skips meta.actions/subjects coverage and meta.operators registration checks at construction", () => {
    expect(() =>
      Policy.from(
        { version: "0.1", meta: { actions: ["Read"], operators: ["$hasRole"] }, rules: [["allow", "Write", "Article"]] },
        { emitMeta: false },
      ),
    ).not.toThrow()
  })

  // Spec: https://keycard.cptnfizzbin.dev/spec/v0#rules
  test("false: still runs the structural checks (malformed rule tuples, both-sides-wildcarded conditions)", () => {
    expect(() =>
      Policy.from(
        { version: "0.1", rules: [["allow", "_ANY_", "_ANY_", { owner_id: 1 }]] },
        { emitMeta: false },
      ),
    ).toThrow(PolicyLoadException)
  })

  test("false: a duplicate KeycardConfig catalog key no longer throws at construction", () => {
    const create = createAction()

    expect(() =>
      Policy.from(
        { version: "0.1", rules: [] },
        { emitMeta: false, actions: { create, submit: create } },
      ),
    ).not.toThrow()
  })
})
