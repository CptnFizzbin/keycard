import type { Policy } from "@cptn-fizzbin/keycard-js-core"
import type { Context, FC, PropsWithChildren } from "react"
import { createContext } from "react"

// Null rather than a permissive default, so usePolicy can throw when no
// PolicyProvider is mounted instead of silently granting access.
/** Holds the active `Policy` for the current React subtree; `null` when no `PolicyProvider` is mounted above. */
export const PolicyContext: Context<Policy | null> = createContext<Policy | null>(null)

/** Props for {@link PolicyProvider}. */
export interface PolicyProviderProps<TPolicy extends Policy = Policy> extends PropsWithChildren {
  /** The policy to make available to the component tree below this provider. */
  policy: TPolicy
}

/**
 * Provides a `Policy` to all descendant components. Mount once near the root
 * of the application (or per authenticated session) with the policy built for
 * the current user.
 */
export const PolicyProvider: FC<PolicyProviderProps> = ({ policy, children }) => (
  <PolicyContext.Provider value={policy}>{children}</PolicyContext.Provider>
)
