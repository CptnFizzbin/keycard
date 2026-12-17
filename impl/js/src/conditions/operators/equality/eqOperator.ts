/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { createOperator } from "../operator.ts"

/** `$eq` - strict (`===`) equality; values of different types are unequal, never a type mismatch. */
export const EqOperator = createOperator("$eq", (subject, value) => subject === value)
