/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { cleanup } from "@testing-library/react"
import { afterEach } from "vitest"

// Testing Library only registers its automatic cleanup when test globals are
// enabled, and this package's tests import from vitest explicitly instead.
afterEach(() => {
  cleanup()
})
