import { defineConfig } from "tsdown"

export default defineConfig({
  exports: {
    devExports: true,
  },
  outDir: "./dist",
  clean: true,
  sourcemap: true,
  unbundle: true,
  inputOptions: {
    // Inlining a constant drops its export from the module that declares it,
    // and the tests run against these modules one by one.
    optimization: { inlineConst: false },
  },
  outputOptions: {
    format: "esm",
  },
})
