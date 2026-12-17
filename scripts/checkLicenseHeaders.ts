#!/usr/bin/env -S npx tsx
/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"

const HEADER = [
  "/*! This Source Code Form is subject to the terms of the Mozilla Public",
  " * License, v. 2.0. If a copy of the MPL was not distributed with this",
  " * file, You can obtain one at https://mozilla.org/MPL/2.0/. */",
].join("\n")

// Mirrors the first-party code the MPL header applies to; the website keeps its own license.
const PATHSPECS = [":(glob)impl/**/*.ts", ":(glob)impl/**/*.java", ":(glob)impl/**/*.cs", ":(glob)scripts/*.ts", ":(glob)*.ts"]

/** Checks that every tracked first-party TS, Java and C# file starts with the MPL 2.0 header, and exits non-zero otherwise. */
function main(): void {
  const files = execFileSync("git", ["ls-files", ...PATHSPECS], { encoding: "utf8" })
    .split("\n")
    .filter(Boolean)

  const missing = files.filter((file) => {
    const text = readFileSync(file, "utf8").replace(/\r\n/g, "\n")
    // A shebang has to stay on the first line, so the header follows it.
    const body = text.startsWith("#!") ? text.slice(text.indexOf("\n") + 1) : text
    return !body.startsWith(HEADER)
  })

  if (missing.length > 0) {
    console.error(`Missing the MPL 2.0 header:\n${missing.map((file) => `  ${file}`).join("\n")}`)
    process.exit(1)
  }
  console.log(`MPL 2.0 header present in all ${files.length} files.`)
}

main()
