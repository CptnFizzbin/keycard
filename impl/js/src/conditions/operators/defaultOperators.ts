/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { HasOperator } from "./collection/hasOperator.ts"
import { InOperator } from "./collection/inOperator.ts"
import { AlwaysOperator, NeverOperator } from "./constant/constantOperator.ts"
import { EqOperator } from "./equality/eqOperator.ts"
import { NeOperator } from "./equality/neOperator.ts"
import { FieldOperator } from "./field/fieldOperator.ts"
import { AndOperator } from "./logical/andOperator.ts"
import { NotOperator } from "./logical/notOperator.ts"
import { OrOperator } from "./logical/orOperator.ts"
import { GtOperator } from "./numeric/gtOperator.ts"
import { GteOperator } from "./numeric/gteOperator.ts"
import { LtOperator } from "./numeric/ltOperator.ts"
import { LteOperator } from "./numeric/lteOperator.ts"
import type { AnyOperator } from "./operator.ts"
import { SubstrOperator } from "./string/substrOperator.ts"

export const DefaultOperators: AnyOperator[] = [
  EqOperator,
  NeOperator,
  GtOperator,
  GteOperator,
  LtOperator,
  LteOperator,
  InOperator,
  HasOperator,
  SubstrOperator,
  OrOperator,
  AndOperator,
  NotOperator,
  AlwaysOperator,
  NeverOperator,
  FieldOperator,
]

export const BUILTIN_OPERATOR_NAMES: ReadonlySet<string> = new Set(DefaultOperators.map((op) => op.name))
