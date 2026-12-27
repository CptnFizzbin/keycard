import Box from "@mui/material/Box"
import Typography from "@mui/material/Typography"

import { LanguageSwapper } from "./languageSwapper.tsx"

const PROGRAMMING_LANGUAGES = ["Java", "JavaScript", "TypeScript"] as const
const SERIALIZE_LANGUAGES = ["JSON", "YAML", "CBOR", "TOML", "ProtoBuf", "XML"] as const

const STEPS = [
  { label: "Define in", languages: PROGRAMMING_LANGUAGES },
  { label: "Serialize to", languages: SERIALIZE_LANGUAGES },
  { label: "Enforce in", languages: PROGRAMMING_LANGUAGES },
]

/** The define, serialize and enforce steps of a policy, with example languages for each. */
export function HeroFlow() {
  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 4, mt: 3 }}>
      {STEPS.map((step) => (
        <Box key={step.label}>
          <Typography>{step.label}</Typography>
          <LanguageSwapper languages={step.languages} />
        </Box>
      ))}
    </Box>
  )
}
