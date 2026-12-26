import { defineConfig } from "vitest/config"

import { testDist } from "../../scripts/test-dist.mts"

export default defineConfig({
  plugins: [testDist()],
  test: {
    globals: true,
    environment: "node",
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
  },
})
