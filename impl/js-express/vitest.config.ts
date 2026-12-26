/// <reference types="vitest/config" />
import { defineConfig } from "vite"

import { testDist } from "../../scripts/test-dist.mts"

export default defineConfig({
  plugins: [testDist()],
  test: {
    environment: "node",
    passWithNoTests: true,
  },
})
