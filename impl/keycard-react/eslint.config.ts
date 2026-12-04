import engtools from "@ot-engtools/eslint-plugin"
import type { Linter } from "eslint"

const config: Linter.Config[] = [
  ...engtools.configFactory({
    react: true,
  }),
]

export default config
