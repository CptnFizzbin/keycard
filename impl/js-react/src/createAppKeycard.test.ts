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
