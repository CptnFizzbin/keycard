/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { PolicyTypeMismatchError } from "../../../errors/policyTypeMismatchError.ts"
import { createOperator } from "../operator.ts"

/** `$has` - true when the `subject` array contains the operand. `subject` MUST be an array. */
export const HasOperator = createOperator("$has", (subject, value) => {
  if (!Array.isArray(subject)) {
    throw new PolicyTypeMismatchError({ subject: { expected: "array", received: typeof subject } })
  }

  return subject.some((v) => v === value)
})
