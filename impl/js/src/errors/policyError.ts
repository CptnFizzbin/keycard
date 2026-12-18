/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { PolicyErrorType } from "./policyErrorType.ts"
import type { ComplexPolicyCheck } from "../policy/complexPolicyCheck.ts"

/** Optional detail attached to a denial error. */
export interface PolicyErrorContext {
  /** Discriminant error handlers can map to a status. Unset for errors that aren't access denials. */
  errorType?: PolicyErrorType | string

  /** The check that failed, when the denial came from a `ComplexPolicyCheck`. */
  check?: ComplexPolicyCheck
}

/** Base class of every error KeyCard throws; also thrown directly by `Policy.require()` when the check is denied. */
export class PolicyError extends Error {
  readonly errorType?: PolicyErrorType | string
  readonly check?: ComplexPolicyCheck

  constructor(message: string, context: PolicyErrorContext = {}) {
    super(message)
    this.name = "PolicyError"
    this.errorType = context.errorType
    this.check = context.check
  }
}

/** Type guard that returns `true` when `obj` is a {@link PolicyError}. */
export const isPolicyError = (obj: unknown): obj is PolicyError => obj instanceof PolicyError
