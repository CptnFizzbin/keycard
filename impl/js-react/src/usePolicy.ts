import type { AnyPolicy } from "@ot-engtools/keycard/v1"
import { useContext } from "react"

import { PolicyContext } from "./context.tsx"

/**
 * Returns the nearest `Policy` provided by a `PolicyProvider`. The generic
 * parameter lets callers recover their app-specific typed policy without a
 * cast at every call site:
 *
 * Throws if called outside a `PolicyProvider` so permission checks never
 * silently fall through to a missing policy.
 *
 * @public
 *
 * @example
 * ```ts
 * const policy = usePolicy<AppPolicy>();
 * ```
 */
export function usePolicy<TPolicy extends AnyPolicy = AnyPolicy>(): TPolicy {
  const policy = useContext(PolicyContext)

  if (!policy) {
    throw new Error(
      "usePolicy must be called inside a <PolicyProvider>. "
      + "Make sure a PolicyProvider is mounted above this component in the tree.",
    )
  }

  return policy as TPolicy
}
