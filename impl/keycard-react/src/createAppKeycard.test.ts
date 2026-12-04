import type { Policy as PolicyV0 } from "@ot-engtools/keycard"
import type { Policy as PolicyV1 } from "@ot-engtools/keycard/v1"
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

describe("createAppKeycard policy versions", () => {
  it("accepts v0 and v1 policy types", () => {
    expect(createAppKeycard<PolicyV1>().Can).toBe(Can)
    expect(createAppKeycard<PolicyV0>().Can).toBe(Can)
  })
})
