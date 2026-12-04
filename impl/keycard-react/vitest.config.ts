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
