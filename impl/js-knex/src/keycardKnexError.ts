/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { PolicyError } from "@cptn-fizzbin/keycard-js-core"

/** Thrown when a policy's conditions can't be translated to SQL for the query's dialect - an operator with no Knex translation, for example. */
export class KeycardKnexError extends PolicyError {
  constructor(message: string) {
    super(message)
    this.name = "KeycardKnexError"
  }
}
