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
