/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { defineConfig } from "tsdown"

// The bundler drops source comments, so the MPL notice is re-added to every emitted file.
const MPL_NOTICE = [
  "/*! This Source Code Form is subject to the terms of the Mozilla Public",
  " * License, v. 2.0. If a copy of the MPL was not distributed with this",
  " * file, You can obtain one at https://mozilla.org/MPL/2.0/. */",
].join("\n")

export default defineConfig({
  banner: { js: MPL_NOTICE, dts: MPL_NOTICE },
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
