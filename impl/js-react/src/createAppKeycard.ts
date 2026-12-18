import type { AnyPolicy } from "@ot-engtools/keycard/v1"
import type { FC } from "react"

import type { PermissionProps } from "./components.ts"
import { Can, Cannot } from "./components.ts"
import type { PolicyProviderProps } from "./context.tsx"
import { PolicyProvider } from "./context.tsx"
import { usePolicy } from "./usePolicy.ts"

/**
 * The fully typed surface area produced by `createAppKeycard`. Bundles the
 * `Can`, `Cannot`, and `PolicyProvider` components together with the `usePolicy`
 * hook, all pre-parameterized with `TPolicy` so consumers don't need manual
 * type casts at each call site.
 * @public
 */
export interface AppKeycard<TPolicy extends AnyPolicy> {
  Can: FC<PermissionProps<TPolicy>>
  Cannot: FC<PermissionProps<TPolicy>>
  PolicyProvider: FC<PolicyProviderProps<TPolicy>>
  usePolicy: () => TPolicy
}

/**
 * Produces a set of React components and hooks that are pre-bound to a specific
 * `Policy` type, giving the rest of the application a single, fully typed
 * permission API without per-call generic annotations.
 * @public
 */
export function createAppKeycard<TPolicy extends AnyPolicy>(): AppKeycard<TPolicy> {
  return {
    Can: Can as FC<PermissionProps<TPolicy>>,
    Cannot: Cannot as FC<PermissionProps<TPolicy>>,
    PolicyProvider: PolicyProvider as FC<PolicyProviderProps<TPolicy>>,
    usePolicy: usePolicy as () => TPolicy,
  }
}
