/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { PolicyError } from "./policyError.ts"

/**
 * Thrown at the call site when `PolicyBuilder` or a `KeycardConfig` catalog
 * is given an invalid argument: a rule wildcarded on both action and subject
 * that carries a Conditions element, an unregistered dynamic Action/Subject,
 * or one Action/Subject registered under two catalog keys.
 */
export class PolicyArgumentError extends PolicyError {
  constructor(message: string) {
    super(message)
    this.name = "PolicyArgumentError"
  }
}
