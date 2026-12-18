/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Policy } from "@cptn-fizzbin/keycard-js-core"
import type { FC } from "react"

import type { PermissionProps } from "./components.ts"
import { Can, Cannot } from "./components.ts"
import type { PolicyProviderProps } from "./context.tsx"
import { PolicyProvider } from "./context.tsx"
import { usePolicy } from "./usePolicy.ts"

/**
 * The `Can`, `Cannot` and `PolicyProvider` components and the `usePolicy`
 * hook, all typed for `TPolicy`, as returned by {@link createAppKeycard}.
 */
export interface AppKeycard<TPolicy extends Policy> {
  Can: FC<PermissionProps<TPolicy>>
  Cannot: FC<PermissionProps<TPolicy>>
  PolicyProvider: FC<PolicyProviderProps<TPolicy>>
  usePolicy: () => TPolicy
}

/**
 * Returns the components and hook of this package typed for one application
 * policy type, so call sites need no generic annotations. Each member is the
 * same component or hook as the matching standalone export; only the types
 * differ.
 *
 * @example
 * ```ts
 * export const { Can, Cannot, PolicyProvider, usePolicy } = createAppKeycard<AppPolicy>()
 * ```
 */
export function createAppKeycard<TPolicy extends Policy>(): AppKeycard<TPolicy> {
  return {
    Can: Can as FC<PermissionProps<TPolicy>>,
    Cannot: Cannot as FC<PermissionProps<TPolicy>>,
    PolicyProvider: PolicyProvider as FC<PolicyProviderProps<TPolicy>>,
    usePolicy: usePolicy as () => TPolicy,
  }
}
