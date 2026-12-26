import { cleanup } from "@testing-library/react"
import { afterEach } from "vitest"

// Testing Library only registers its automatic cleanup when test globals are
// enabled, and this package's tests import from vitest explicitly instead.
afterEach(() => {
  cleanup()
})
