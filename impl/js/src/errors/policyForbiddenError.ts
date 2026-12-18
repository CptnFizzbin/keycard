/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { PolicyErrorContext } from "./policyError.ts"
import { PolicyError } from "./policyError.ts"
import { PolicyErrorType } from "./policyErrorType.ts"

/** Thrown by `Policy.requireOrForbidden()` when the check is denied: the resource exists but the caller lacks access. */
export class PolicyForbiddenError extends PolicyError {
  constructor(message: string, context: Omit<PolicyErrorContext, "errorType"> = {}) {
    super(message, { ...context, errorType: PolicyErrorType.Forbidden })
    this.name = "PolicyForbiddenError"
  }
}
