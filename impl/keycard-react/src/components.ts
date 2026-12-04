import type { AnyPolicy, AnyPolicyActions, AnyPolicySubjects } from "@ot-engtools/keycard/v1"
import type { ReactNode, PropsWithChildren } from "react"

import { usePolicy } from "./usePolicy.ts"

/** The check methods v0 and v1 policies share, loosened because the props are typed against the concrete policy. */
interface Checkable {
  /* eslint-disable @typescript-eslint/no-explicit-any -- v0 and v1 parameter types are incompatible */
  can(action: any, subject: any): boolean
  cannot(action: any, subject: any): boolean
  /* eslint-enable @typescript-eslint/no-explicit-any */
}

/**
 * Props shared by permission-gate components. Both `action` and `subject` must
 * be valid members of the policy in scope so TypeScript catches mismatched
 * permission checks at compile time when a typed policy is supplied.
 * @public
 */
export interface PermissionProps<
  TPolicy extends AnyPolicy = AnyPolicy,
> extends PropsWithChildren {
  action: AnyPolicyActions<TPolicy>
  subject: AnyPolicySubjects<TPolicy>
}

/**
 * Renders its children only when the active policy permits `action` on `subject`.
 * Returns `null` when the check fails, leaving nothing in the DOM.
 * @public
 */
export function Can<TPolicy extends AnyPolicy = AnyPolicy>(props: PermissionProps<TPolicy>): ReactNode {
  const policy: Checkable = usePolicy()
  return policy.can(props.action, props.subject) ? props.children : null
}

/**
 * Renders its children only when the active policy denies `action` on `subject`.
 * Returns `null` when the check passes, leaving nothing in the DOM.
 * @public
 */
export function Cannot<TPolicy extends AnyPolicy = AnyPolicy>(props: PermissionProps<TPolicy>): ReactNode {
  const policy: Checkable = usePolicy()
  return policy.cannot(props.action, props.subject) ? props.children : null
}
