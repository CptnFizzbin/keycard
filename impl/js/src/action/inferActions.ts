/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Action } from "./action.ts"

/**
 * Infers the union of `Action` types expected by `PolicyBuilder`/`Policy`
 * from an actions map, so callers don't have to spell out
 * `typeof Actions[keyof typeof Actions]` by hand.
 *
 * @example
 * const Actions = {
 *   Create: createAction("Create"),
 *   Read: createAction("Read"),
 * } as const;
 *
 * type AppActions = InferActions<typeof Actions>;
 * new PolicyBuilder<AppActions, AppSubjects>()
 */
export type InferActions<T extends Record<string, Action>> = T[keyof T]
