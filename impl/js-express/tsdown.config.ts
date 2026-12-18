/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { defineConfig } from "tsdown"

export default defineConfig({
  exports: {
    devExports: true,
  },
  outDir: "./dist",
  clean: true,
  sourcemap: true,
  unbundle: true,
  outputOptions: {
    format: "esm",
  },
})
