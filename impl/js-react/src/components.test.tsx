/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Policy } from "@cptn-fizzbin/keycard-js-core"
import { createAction, createSubject, PolicyBuilder } from "@cptn-fizzbin/keycard-js-core"
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { createAppKeycard } from "./createAppKeycard.ts"

const read = createAction("read")
const write = createAction("write")
const doc = createSubject("doc")

type DocPolicy = Policy<typeof read | typeof write, typeof doc>

const { Can, Cannot, PolicyProvider, usePolicy } = createAppKeycard<DocPolicy>()

const policy: DocPolicy = new PolicyBuilder<typeof read | typeof write, typeof doc>()
  .allow(read, doc)
  .build()

describe("Can / Cannot", () => {
  it("renders Can children only for allowed checks", () => {
    // Act
    render(
      <PolicyProvider policy={policy}>
        <Can action={read} subject={doc}>can-read</Can>
        <Can action={write} subject={doc}>can-write</Can>
      </PolicyProvider>,
    )

    // Assert
    expect(screen.getByText("can-read")).not.toBeNull()
    expect(screen.queryByText("can-write")).toBeNull()
  })

  it("renders Cannot children only for denied checks", () => {
    // Act
    render(
      <PolicyProvider policy={policy}>
        <Cannot action={read} subject={doc}>cannot-read</Cannot>
        <Cannot action={write} subject={doc}>cannot-write</Cannot>
      </PolicyProvider>,
    )

    // Assert
    expect(screen.queryByText("cannot-read")).toBeNull()
    expect(screen.getByText("cannot-write")).not.toBeNull()
  })
})

describe("usePolicy", () => {
  it("throws outside a PolicyProvider", () => {
    // Arrange
    const Probe = () => {
      usePolicy()
      return null
    }

    // Act & Assert
    expect(() => render(<Probe />)).toThrow(/PolicyProvider/)
  })
})
