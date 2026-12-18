/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Policy, PolicyActions, PolicySubjects } from "@cptn-fizzbin/keycard-js-core"
import type { PropsWithChildren, ReactNode } from "react"

import { usePolicy } from "./usePolicy.ts"

/**
 * Props shared by the permission-gate components. With a typed policy,
 * `action` and `subject` must belong to it, so mismatched checks fail to
 * compile.
 */
export interface PermissionProps<TPolicy extends Policy = Policy> extends PropsWithChildren {
  action: PolicyActions<TPolicy>
  subject: PolicySubjects<TPolicy>
}

/** Renders its children only when the active policy permits `action` on `subject`; otherwise renders nothing. */
export function Can<TPolicy extends Policy = Policy>(props: PermissionProps<TPolicy>): ReactNode {
  const policy = usePolicy<TPolicy>()
  return policy.can(props.action, props.subject) ? props.children : null
}

/** Renders its children only when the active policy denies `action` on `subject`; otherwise renders nothing. */
export function Cannot<TPolicy extends Policy = Policy>(props: PermissionProps<TPolicy>): ReactNode {
  const policy = usePolicy<TPolicy>()
  return policy.cannot(props.action, props.subject) ? props.children : null
}
