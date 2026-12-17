/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { PolicyError } from "./policyError.ts"

/**
 * Thrown when constructing a `Policy` from a `PolicyDefinition` whose
 * `version` this implementation doesn't support - a different MAJOR, or a
 * MINOR higher than it understands. `PATCH` never affects this decision.
 */
export class PolicyVersionException extends PolicyError {
  constructor(message: string) {
    super(message)
    this.name = "PolicyVersionException"
  }
}
