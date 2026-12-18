/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { describe, expect, test } from "vitest"

import type { ComplexPolicyCheck } from "./complexPolicyCheck.ts"
import {
  requirePermission,
  requirePermissionOrForbidden,
  requirePermissionOrNotFound,
  resolveComplexCheck,
} from "./complexPolicyCheck.ts"
import { Policy } from "./policy.ts"
import { createAction } from "../action/index.ts"
import { isPolicyError, PolicyError, PolicyErrorType, PolicyForbiddenError, PolicyNotFoundError } from "../errors/index.ts"
import { createSubject } from "../subject/index.ts"

const Read = createAction("Read")
const Update = createAction("Update")
const Task = createSubject<{ assigneeId: string }>("Task")
const Project = createSubject("Project")

const policy = Policy.from({
  version: "0.1",
  rules: [
    ["allow", "Read", "Task"],
    ["allow", "Update", "Task", { assigneeId: "me" }],
    ["allow", "Read", "Project"],
  ],
})

describe("resolveComplexCheck", () => {
  test("evaluates tuples, booleans and falsy leaves", () => {
    expect(resolveComplexCheck(policy, [Read, Task])).toBe(true)
    expect(resolveComplexCheck(policy, [Update, Project])).toBe(false)
    expect(resolveComplexCheck(policy, true)).toBe(true)
    expect(resolveComplexCheck(policy, null)).toBe(false)
    expect(resolveComplexCheck(policy, undefined)).toBe(false)
  })

  test("and / or compose nested checks", () => {
    const mine = Task.wrap({ assigneeId: "me" })
    const theirs = Task.wrap({ assigneeId: "you" })

    expect(resolveComplexCheck(policy, { and: [[Update, mine], [Read, Project]] })).toBe(true)
    expect(resolveComplexCheck(policy, { and: [[Update, mine], [Update, theirs]] })).toBe(false)
    expect(resolveComplexCheck(policy, { or: [[Update, theirs], [Read, Project]] })).toBe(true)
    expect(resolveComplexCheck(policy, { or: [] })).toBe(false)
    expect(resolveComplexCheck(policy, { and: [] })).toBe(true)
  })
})

describe("requirePermission*", () => {
  const denied: ComplexPolicyCheck<typeof policy> = [Update, Project]

  test("does nothing when the check passes", () => {
    expect(() => requirePermission(policy, [Read, Task])).not.toThrow()
  })

  test("throws a Forbidden PolicyError carrying the check", () => {
    const error = captured(() => requirePermission(policy, denied))

    expect(error).toBeInstanceOf(PolicyForbiddenError)
    expect(error).toMatchObject({ message: "Permission denied", errorType: PolicyErrorType.Forbidden, check: denied })
  })

  test("OrNotFound / OrForbidden force the error type; custom types pass through", () => {
    expect(captured(() => requirePermissionOrNotFound(policy, denied))).toBeInstanceOf(PolicyNotFoundError)
    expect(captured(() => requirePermissionOrForbidden(policy, denied, { errorType: "x" })))
      .toBeInstanceOf(PolicyForbiddenError)

    const custom = captured(() => requirePermission(policy, denied, { errorType: "Teapot", errorMessage: "short" }))
    expect(custom).toMatchObject({ message: "short", errorType: "Teapot" })
    expect(custom).not.toBeInstanceOf(PolicyForbiddenError)
  })
})

describe("Policy.filterAccessible", () => {
  test("returns a predicate over claims that evaluates instance conditions", () => {
    const tasks = [{ assigneeId: "me" }, { assigneeId: "you" }]

    expect(tasks.filter(policy.filterAccessible(Update, Task))).toEqual([{ assigneeId: "me" }])
    expect(tasks.filter(policy.filterAccessible(Read, Task))).toEqual(tasks)
  })
})

describe("errors", () => {
  test("isPolicyError narrows PolicyError and its subclasses", () => {
    expect(isPolicyError(new PolicyNotFoundError("x"))).toBe(true)
    expect(isPolicyError(new Error("x"))).toBe(false)
  })

  test("require() denial has errorType Forbidden", () => {
    expect(captured(() => policy.require(Update, Project))).toMatchObject({ errorType: PolicyErrorType.Forbidden })
    expect(new PolicyError("x").errorType).toBeUndefined()
  })
})

function captured(fn: () => void): unknown {
  try {
    fn()
  } catch (error) {
    return error
  }
  throw new Error("expected function to throw")
}
