import type { SidebarsConfig } from "@docusaurus/plugin-content-docs"

const sidebars: SidebarsConfig = {
  jsSidebar: [
    "intro",
    "api-reference",
    "examples",
    "real-backend",
    {
      type: "category",
      label: "Integrations",
      items: ["knex", "express", "react"],
    },
  ],
}

export default sidebars
