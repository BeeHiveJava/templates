# templates

Scaffolds a [Vite+](https://viteplus.dev) workspace, and holds what every scaffolded repository shares:

- [`@beehivejava/config`](packages/config): the Vite+ config (format, lint, staged checks and tasks) and the TypeScript configs
- [`node.yaml`](.github/workflows/node.yaml): the CI workflow, running the `lint`, `test`, `build` and `deploy` tasks. `lint` checks formatting, lint and types, and `test` runs every test from the root with `vp test`. `build` runs the script of that name in every package that has it, and fails when no package does. A repository in another organisation gets no secrets through `secrets: inherit`, so it passes them all as one: `secrets: { SECRETS: ${{ toJSON(secrets) }} }`
- [`renovate.json`](.github/renovate.json): the Renovate preset

This repository is scaffolded the same way: everything except `.github`, `packages`, `scaffold` and this file is copied, then [`scaffold`](scaffold) is layered on top.

## Scaffold

```sh
curl -fsSL https://raw.githubusercontent.com/beehivejava/templates/main/init.sh | bash
```

Local test, using the local `@beehivejava/config`:

```sh
mkdir -p /tmp/test && cd /tmp/test && TEMPLATE=/workspaces/templates bash /workspaces/templates/init.sh
```

## Extend the config

`defineConfig` merges plain objects key by key and puts `lint.overrides` after the shared ones; anything else (a string, an array) replaces what it overrides:

```ts
import { defineConfig } from "@beehivejava/config/vite";

export default defineConfig({
  fmt: { printWidth: 100 },
  lint: { rules: { "unicorn/no-null": "off" } },
  run: { tasks: { lint: "vp run codegen && vp check" } }
});
```

The lint rules are the strict presets of [Ultracite](https://www.ultracite.ai) and [Effect](https://github.com/Effect-TS/tsgo), so their updates bring new rules along. [`vite.js`](packages/config/vite.js) holds the few exceptions; add one only when a rule can't be met.

Oxlint doesn't know Effect's rules by itself. `pnpm install` runs `effect-tsgo patch`, Effect's own setup, which replaces Oxlint and its type checker in `node_modules` with builds that do. It supports a few versions of them, so `pnpm install` fails when Vite+ brings one that Effect doesn't support yet: update Vite+ later in that case.

## Commit hooks

`pnpm install` runs `vp config`, which points git at [`.vite-hooks`](.vite-hooks): the pre-commit hook runs `vp staged`, formatting and linting the staged files. In the devcontainer this happens on creation.
