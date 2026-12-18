/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/** A named action - the Action position of a rule. Construct via `createAction`. */
export interface Action<T extends string = string> {
  readonly id: string
  readonly name: T
  readonly __brand: "action"
  /**
   * Set only by `createAction()` called with no name - `name` then holds a
   * randomly-generated id rather than a developer-chosen name, and this
   * Action MUST be registered (as a catalog value) in the `KeycardConfig`
   * handed to any `PolicyBuilder`/`Policy` that uses it, so its catalog key
   * can resolve to a real, stable, serializable name.
   */
  readonly __dynamic?: true
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyAction = Action<any>

/**
 * A keyed collection of Actions. A dynamic (no-name) `createAction()` result
 * takes its key as its serialized name, which makes it stable and serializable
 * (GLOSSARY.md "Catalog"); an explicitly named Action keeps its own name.
 * Handed to `PolicyBuilder`/`Policy` via `KeycardConfig.actions`.
 */
export type ActionsRecord = Record<string, AnyAction>
