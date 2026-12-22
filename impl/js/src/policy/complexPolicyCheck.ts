/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { PolicyError, PolicyForbiddenError, PolicyNotFoundError, PolicyErrorType } from "../errors/index.ts"
import type { Policy } from "./policy.ts"

/** A union of all JavaScript falsy values, so a check can be written as `isOwner && [action, subject]`. */
export type Falsy = false | 0 | "" | null | undefined

/** The action union of a concrete `Policy` type. */
export type PolicyActions<TPolicy extends Policy> =
  TPolicy extends Policy<infer TActions, infer _TSubjects> ? TActions : never

/** The subject union of a concrete `Policy` type. */
export type PolicySubjects<TPolicy extends Policy> =
  TPolicy extends Policy<infer _TActions, infer TSubjects> ? TSubjects : never

/**
 * A single permission check: an `[action, subject]` tuple, a boolean, or a
 * falsy value that unconditionally denies.
 */
export type PolicyCheck<TPolicy extends Policy = Policy> =
  | boolean
  | Falsy
  | [action: PolicyActions<TPolicy>, subject: PolicySubjects<TPolicy>]

/**
 * A single check or a boolean tree of nested checks joined by `or` (any must
 * pass) or `and` (all must pass). Evaluate with {@link resolveComplexCheck}.
 */
export type ComplexPolicyCheck<TPolicy extends Policy = Policy> =
  | PolicyCheck<TPolicy>
  | { or: ComplexPolicyCheck<TPolicy>[] }
  | { and: ComplexPolicyCheck<TPolicy>[] }

/** Options for the `requirePermission*` functions. */
export interface RequirePermissionOptions {
  errorType?: PolicyErrorType | string
  errorMessage?: string
}

// A standalone function rather than a `Policy` method on purpose: the extra
// call-site friction nudges callers to `can` / `require` first and compose
// checks only when an operation genuinely spans multiple subjects.
/**
 * Evaluates `check` against `policy`: tuples call `policy.can`, `or` passes when
 * any child passes, `and` only when every child passes.
 */
export function resolveComplexCheck<TPolicy extends Policy>(
  policy: TPolicy,
  check: ComplexPolicyCheck<TPolicy>,
): boolean {
  if (Array.isArray(check)) {
    const [action, subject] = check
    return policy.can(action, subject)
  }

  if (check !== null && typeof check === "object") {
    if ("or" in check) return check.or.some((child) => resolveComplexCheck(policy, child))
    if ("and" in check) return check.and.every((child) => resolveComplexCheck(policy, child))
  }

  return !!check
}

/** Throws a `PolicyError` (default message `"Permission denied"`) when `check` does not pass against `policy`. */
export function requirePermission<TPolicy extends Policy>(
  policy: TPolicy,
  check: ComplexPolicyCheck<TPolicy>,
  options: RequirePermissionOptions = {},
): void {
  if (resolveComplexCheck(policy, check)) return

  const message = options.errorMessage ?? "Permission denied"
  const context = { check: check as ComplexPolicyCheck }

  if (options.errorType === PolicyErrorType.NotFound) throw new PolicyNotFoundError(message, context)
  if (options.errorType === undefined || options.errorType === PolicyErrorType.Forbidden) {
    throw new PolicyForbiddenError(message, context)
  }
  throw new PolicyError(message, { ...context, errorType: options.errorType })
}

/** {@link requirePermission} with `errorType` forced to `NotFound`. */
export function requirePermissionOrNotFound<TPolicy extends Policy>(
  policy: TPolicy,
  check: ComplexPolicyCheck<TPolicy>,
  options: RequirePermissionOptions = {},
): void {
  requirePermission(policy, check, { ...options, errorType: PolicyErrorType.NotFound })
}

/** {@link requirePermission} with `errorType` forced to `Forbidden`. */
export function requirePermissionOrForbidden<TPolicy extends Policy>(
  policy: TPolicy,
  check: ComplexPolicyCheck<TPolicy>,
  options: RequirePermissionOptions = {},
): void {
  requirePermission(policy, check, { ...options, errorType: PolicyErrorType.Forbidden })
}
