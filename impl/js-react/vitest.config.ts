/// <reference types="vitest/config" />
import * as path from "node:path"

import { defineConfig } from "vite"

import { testDist } from "../../scripts/test-dist.mts"

export default defineConfig({
  plugins: [testDist()],
  test: {
    environment: "happy-dom",
    passWithNoTests: true,
    setupFiles: [
      path.resolve(import.meta.dirname, "./vitest.setup.ts"),
    ],
  },
})
