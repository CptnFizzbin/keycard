/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Policy } from "@cptn-fizzbin/keycard-js-core"
import { useContext } from "react"

import { PolicyContext } from "./context.tsx"

/**
 * Returns the nearest `Policy` provided by a `PolicyProvider`, typed as
 * `TPolicy`. Throws when called outside a `PolicyProvider`, so permission
 * checks never silently fall through to a missing policy.
 *
 * @example
 * ```ts
 * const policy = usePolicy<AppPolicy>()
 * ```
 */
export function usePolicy<TPolicy extends Policy = Policy>(): TPolicy {
  const policy = useContext(PolicyContext)

  if (!policy) {
    throw new Error(
      "usePolicy must be called inside a <PolicyProvider>. "
      + "Make sure a PolicyProvider is mounted above this component in the tree.",
    )
  }

  return policy as TPolicy
}
