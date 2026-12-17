/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

export type { Condition } from "./condition.ts"
export { ConditionResolver } from "./conditionResolver.ts"
export type { Operator, OperatorsRecord, OperatorContext, OperatorResolver } from "./operators/operator.ts"
export { createOperator } from "./operators/operator.ts"
