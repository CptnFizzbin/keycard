/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Action } from "./action.ts"
import { randomId } from "../lib/randomId.ts"

export function createAction<T extends string = string>(name?: T): Action<T> {
  const id = randomId()
  if (name === undefined) return { id: id, name: id as T, __brand: "action", __dynamic: true }
  return { id, name, __brand: "action" }
}
