/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/// <reference types="vitest/config" />
import * as path from "node:path"

import { defineConfig } from "vite"

export default defineConfig({
  test: {
    environment: "happy-dom",
    passWithNoTests: true,
    setupFiles: [
      path.resolve(import.meta.dirname, "./vitest.setup.ts"),
    ],
  },
})
