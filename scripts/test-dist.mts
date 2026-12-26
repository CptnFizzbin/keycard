import { existsSync, readFileSync } from "node:fs"

import type { Plugin } from "vite"

const PACKAGE_SOURCE = /^(.*\/impl\/js(?:-[a-z0-9-]+)?)\/src\/(.+)\.tsx?$/
const TEST_FILE = /\.test\.tsx?$/
const COMMENT = /\/\*[\s\S]*?\*\/|\/\/.*/g
const RE_EXPORT = /export\s+(?:type\s+)?(?:\*(?:\s+as\s+\w+)?|\{[^}]*\})\s+from\s+["'][^"']+["'];?/g

/**
 * Vite plugin that, when `KEYCARD_TEST_TARGET=dist`, runs a JS package's tests
 * against the built output of every JS package instead of its sources. Fails
 * the run if an imported module hasn't been built.
 */
export function testDist(): Plugin | false {
  if (process.env.KEYCARD_TEST_TARGET !== "dist") return false

  return {
    name: "keycard:test-dist",
    enforce: "pre",
    async resolveId(source, importer, options) {
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true })
      const match = resolved?.id.match(PACKAGE_SOURCE)
      if (!match || TEST_FILE.test(match[0])) return resolved

      const [sourceFile, packageDir, modulePath] = match
      const builtFile = `${packageDir}/dist/${modulePath}.mjs`
      if (!existsSync(builtFile)) {
        // The build emits nothing for a module that only re-exports. Loading
        // its source is equivalent, as each target is redirected in turn.
        const code = readFileSync(sourceFile, "utf8").replace(COMMENT, "").replace(RE_EXPORT, "")
        if (!code.trim()) return resolved

        this.error(`${sourceFile} has no built module at ${builtFile}; run "yarn build" first`)
      }
      return builtFile
    },
  }
}
