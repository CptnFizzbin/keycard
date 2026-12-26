import { defineConfig, globalIgnores } from "eslint/config"

import rootConfig from "../eslint.config.ts"

export default defineConfig([
  rootConfig,
  globalIgnores(["build"]),
  {
    rules: {
      "import-x/no-unresolved": "off",
    },
  },
])
