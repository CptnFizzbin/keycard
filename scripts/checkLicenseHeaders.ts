#!/usr/bin/env -S npx tsx
/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { execFileSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"

const HEADER = [
  "/*! This Source Code Form is subject to the terms of the Mozilla Public",
  " * License, v. 2.0. If a copy of the MPL was not distributed with this",
  " * file, You can obtain one at https://mozilla.org/MPL/2.0/. */",
].join("\n")

// Mirrors the first-party code the MPL header applies to; the website keeps its own license.
const PATHSPECS = [":(glob)impl/**/*.ts", ":(glob)impl/**/*.java", ":(glob)impl/**/*.cs", ":(glob)scripts/*.ts", ":(glob)*.ts"]

/**
 * Checks that every package under `impl/` (core implementations and add-on packages alike) is licensed MPL-2.0 and
 * tracked by changesets. A publishable npm package must declare the license and ship a copy of the root `LICENSE`;
 * every package must be a workspace member, which is what makes changesets version it and write its changelog.
 */
function checkPackages(): string[] {
  const rootWorkspaces: string[] = JSON.parse(readFileSync("package.json", "utf8")).workspaces
  const problems: string[] = []
  const rootLicense = readFileSync("LICENSE", "utf8")

  const manifests = execFileSync("git", ["ls-files", ":(glob)impl/*/package.json", ":(glob)impl/dotnet/src/*/package.json"], { encoding: "utf8" })
    .split("\n")
    .filter(Boolean)

  for (const manifest of manifests) {
    const dir = manifest.replace(/\/package\.json$/, "")
    const pkg = JSON.parse(readFileSync(manifest, "utf8"))

    if (!rootWorkspaces.includes(dir) && !(dir.split("/").length === 2 && rootWorkspaces.includes("impl/*"))) {
      problems.push(`${dir}: not a root workspace, so changesets won't version it`)
    }
    if (pkg.private) continue

    if (pkg.license !== "MPL-2.0") problems.push(`${manifest}: "license" must be "MPL-2.0"`)
    if (!existsSync(`${dir}/LICENSE`) || readFileSync(`${dir}/LICENSE`, "utf8") !== rootLicense) {
      problems.push(`${dir}/LICENSE: missing or different from the root LICENSE`)
    }
  }
  return problems
}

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

  const packageProblems = checkPackages()

  if (missing.length > 0) {
    console.error(`Missing the MPL 2.0 header:\n${missing.map((file) => `  ${file}`).join("\n")}`)
  }
  if (packageProblems.length > 0) {
    console.error(`Package license problems:\n${packageProblems.map((problem) => `  ${problem}`).join("\n")}`)
  }
  if (missing.length > 0 || packageProblems.length > 0) process.exit(1)
  console.log(`MPL 2.0 header present in all ${files.length} files; all packages licensed and tracked.`)
}

main()
