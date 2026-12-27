import { buildDocs, loadDocsConfig } from "@cptn-fizzbin/codex-docs"

const { pages, warnings } = await buildDocs(await loadDocsConfig())

// Broken links are only warnings to Codex Docs, which would let them deploy.
if (warnings.length > 0) throw new Error(warnings.join("\n"))

console.log(`Built ${pages} pages`)
