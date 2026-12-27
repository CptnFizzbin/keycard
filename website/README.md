# Website

The source of [keycard.cptnfizzbin.dev](https://keycard.cptnfizzbin.dev), built with
[Codex Docs](https://github.com/CptnFizzbin/js-toolkit/tree/main/packages/%40cptn-fizzbin/codex-docs).

- `docs.config.yaml` sets the header, footer and navigation.
- `pages/` holds the home page and its components.
- `docs/`, `docs-js/`, `docs-java/` and `spec/` hold the markdown. A new page must be listed in `nav`.

## Local development

```bash
yarn install
yarn start
```

The site is served at `http://localhost:3000/`.

## Build

```bash
yarn build
```

The site is written to `build/`. The build fails on a broken relative link to a page or image; links that start with `/`
and `#anchors` are not checked. The `Website` workflow deploys it to GitHub Pages
from `main`.
