/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { JsonValue } from "../../../lib/json.ts"
import { createOperator } from "../operator.ts"

/** `$ne` - the exact negation of `$eq` for the same subject/value pair. Like `$eq`, never a type mismatch. */
export const NeOperator = createOperator<JsonValue>("$ne", (subject, value, { resolveSubcondition }) => {
  return !resolveSubcondition(subject, { $eq: value })
})
