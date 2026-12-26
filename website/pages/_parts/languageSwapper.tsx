import Box from "@mui/material/Box"
import { useEffect, useState } from "react"

const MIN_INTERVAL_MS = 3000
const MAX_INTERVAL_MS = 5000

/**
 * An inline box that cycles through `languages` in random order.
 *
 * @example
 * <LanguageSwapper languages={["JSON", "YAML"]} />
 */
export function LanguageSwapper({ languages }: { languages: readonly string[] }) {
  const [language, setLanguage] = useState(languages[0])
  const width = Math.max(...languages.map((name) => name.length))

  useEffect(() => {
    const delay = MIN_INTERVAL_MS + Math.random() * (MAX_INTERVAL_MS - MIN_INTERVAL_MS)
    const timeout = setTimeout(() => {
      const others = languages.filter((name) => name !== language)
      setLanguage(others[Math.floor(Math.random() * others.length)])
    }, delay)
    return () => clearTimeout(timeout)
  }, [language, languages])

  return (
    <Box
      component="span"
      sx={{ display: "inline-block", width: `${width + 2}ch`, border: 1, borderColor: "primary.main", color: "primary.main", fontFamily: "monospace", textAlign: "center" }}
    >
      {language}
    </Box>
  )
}
