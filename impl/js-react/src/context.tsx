import type { AnyPolicy } from "@ot-engtools/keycard/v1"
import type { FC, PropsWithChildren } from "react"
import { createContext } from "react"

/**
 * Holds the active Policy for the current React subtree. The value is `null`
 * when no `PolicyProvider` is mounted above the consumer — `usePolicy` turns
 * that into a thrown error so misconfiguration is caught at runtime rather than
 * silently granting all access.
 * @internal
 */
export const PolicyContext = createContext<AnyPolicy | null>(null)

/**
 * Props for `PolicyProvider`. Accepts any concrete `Policy` so that typed
 * application policies flow through without widening to the base `Policy` type.
 * @public
 */
export interface PolicyProviderProps<
  TPolicy extends AnyPolicy = AnyPolicy,
> extends PropsWithChildren {
  /** The policy to make available to the component tree below this provider. */
  policy: TPolicy
}

/**
 * Provides a `Policy` to all descendant components. Mount once near the root
 * of the application (or per authenticated session) after constructing the
 * policy from the current user's roles/claims.
 * @public
 */
export const PolicyProvider: FC<PolicyProviderProps> = ({ policy, children }) => (
  <PolicyContext.Provider value={policy}>{children}</PolicyContext.Provider>
)
