import type { PolicyErrorContext } from "./policyError.ts"
import { PolicyError } from "./policyError.ts"
import { PolicyErrorType } from "./policyErrorType.ts"

/** Thrown by `Policy.requireOrNotFound()` when the check is denied: the resource should appear absent rather than forbidden. */
export class PolicyNotFoundError extends PolicyError {
  constructor(message: string, context: Omit<PolicyErrorContext, "errorType"> = {}) {
    super(message, { ...context, errorType: PolicyErrorType.NotFound })
    this.name = "PolicyNotFoundError"
  }
}
