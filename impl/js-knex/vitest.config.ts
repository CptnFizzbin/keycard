/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/// <reference types="vitest/config" />
import { defineConfig } from "vite"

export default defineConfig({
  test: {
    environment: "node",
    passWithNoTests: true,
  },
})
