/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { AnyCondition } from "../../condition.ts"
import { createOperator } from "../operator.ts"

/** `$not` - the exact negation of the sub-condition against the same subject. */
export const NotOperator = createOperator<unknown, AnyCondition>("$not", (subject, condition, { resolveSubcondition }) => {
  return !resolveSubcondition(subject, condition)
})
