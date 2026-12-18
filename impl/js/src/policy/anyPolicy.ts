import type {
  ComplexPolicyCheck as ComplexPolicyCheckV0,
  Policy as PolicyV0,
  PolicyActions as PolicyActionsV0,
  PolicySubjects as PolicySubjectsV0,
} from "../../v0/index.ts"
import type { ComplexPolicyCheck, PolicyActions, PolicySubjects } from "./complexPolicyCheck.ts"
import type { Policy } from "./policy.ts"

/** Either a v1 `Policy` or a deprecated v0 `Policy` (`@ot-engtools/keycard`). */
export type AnyPolicy = Policy | PolicyV0

/** The action union of a concrete v0 or v1 `Policy` type. */
export type AnyPolicyActions<TPolicy extends AnyPolicy> =
  TPolicy extends Policy ? PolicyActions<TPolicy>
    : TPolicy extends PolicyV0 ? PolicyActionsV0<TPolicy>
    : never

/** The subject union of a concrete v0 or v1 `Policy` type. */
export type AnyPolicySubjects<TPolicy extends AnyPolicy> =
  TPolicy extends Policy ? PolicySubjects<TPolicy>
    : TPolicy extends PolicyV0 ? PolicySubjectsV0<TPolicy>
    : never

/** The `ComplexPolicyCheck` matching the version of `TPolicy`. */
export type AnyPolicyCheck<TPolicy extends AnyPolicy> =
  TPolicy extends Policy ? ComplexPolicyCheck<TPolicy>
    : TPolicy extends PolicyV0 ? ComplexPolicyCheckV0<TPolicy>
    : never
