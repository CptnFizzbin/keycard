/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Action, ActionsRecord } from "./action/index.ts"
import type { AnyOperator, OperatorsRecord } from "./conditions/operators/operator.ts"
import type { Logger } from "./lib/logger.ts"
import { noopLogger } from "./lib/logger.ts"
import { DEFAULT_WILDCARD } from "./policy/wildcards.ts"
import type { Subject, SubjectsRecord } from "./subject/index.ts"

/** Config shared by `Policy` and `PolicyBuilder`, so one object can be handed to both. */
export interface KeycardConfig<TOperators extends AnyOperator = AnyOperator> {
  /**
   * Declared action vocabulary, additive to `meta.actions`. An entry created
   * with an explicit name always serializes as that name, whatever its key; a
   * nameless `createAction()` entry serializes as its key, which is how it gets
   * a stable name.
   *
   * @example
   * const Actions = {
   *   Foobar: createAction("fizzbuzz"), // serialized as "fizzbuzz"
   *   Archive: createAction(),          // serialized as "Archive"
   * }
   */
  actions?: ActionsRecord

  /** Declared subject vocabulary, additive to `meta.subjects` - see `actions`, symmetric for Subjects. */
  subjects?: SubjectsRecord

  /** Custom operators to register alongside the built-ins. */
  operators?: TOperators[] | OperatorsRecord

  /**
   * The action wildcard token - undeclared by default, in which case
   * `PolicyBuilder`'s built `meta.anyAction` comes out undeclared too (the
   * `"_ANY_"` default then applies). An explicit `null` or `false` disables
   * the action wildcard entirely, distinct from leaving this unset.
   *
   * A string is the token itself; an Action is the name it serializes as, so a
   * nameless `createAction()` must also be registered in `actions`, whose key
   * then names the token.
   *
   * @example
   * const Actions = { ANY: createAction(), Read: createAction() }
   * new PolicyBuilder({ actions: Actions, anyAction: Actions.ANY }) // token "ANY"
   */
  anyAction?: Action | string | false | null

  /** The subject wildcard token, symmetric with `anyAction`. */
  anySubject?: Subject | string | false | null

  /**
   * Logger for non-fatal diagnostics: condition type mismatches and malformed
   * conditions during evaluation, and an unregistered dynamic Action/Subject
   * passed to `.can()`/`.cannot()`/`.require()`. Diagnostics are discarded
   * when unset.
   */
  logger?: Logger

  /**
   * When `true` (the default), KeyCard runs fail-fast catalog checks -
   * `PolicyBuilder`/`Policy` reject one Action/Subject registered under two
   * catalog keys, `allow()`/`deny()` reject a dynamic Action/Subject that isn't
   * registered, and `Policy` rejects a definition that doesn't satisfy its own
   * `meta.actions`/`meta.subjects`/`meta.operators` - and a built
   * `PolicyDefinition` includes the diagnostic `meta.actions`/`meta.subjects`/
   * `meta.operators`. Set `false` to skip both, e.g. in production once CI has
   * run the checks. `meta.anyAction`/`meta.anySubject` are always emitted when
   * non-default, since evaluation depends on them.
   */
  emitMeta?: boolean
}

export const defaultKeycardConfig: KeycardConfig = {
  anyAction: DEFAULT_WILDCARD,
  anySubject: DEFAULT_WILDCARD,
  logger: noopLogger,
  emitMeta: true,
  actions: undefined,
  subjects: undefined,
  operators: undefined,
} as const
