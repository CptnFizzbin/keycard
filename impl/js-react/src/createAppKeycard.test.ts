/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { describe, expect, it } from "vitest"

import { Can, Cannot } from "./components.ts"
import { PolicyProvider } from "./context.tsx"
import { createAppKeycard } from "./createAppKeycard.ts"
import { usePolicy } from "./usePolicy.ts"

describe("createAppKeycard", () => {
  it("binds each member to its matching component or hook", () => {
    // Act
    const keycard = createAppKeycard()

    // Assert
    expect(keycard.Can).toBe(Can)
    expect(keycard.Cannot).toBe(Cannot)
    expect(keycard.PolicyProvider).toBe(PolicyProvider)
    expect(keycard.usePolicy).toBe(usePolicy)
  })
})
