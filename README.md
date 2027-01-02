# templates

Scaffolds a [Vite+](https://viteplus.dev) workspace, and holds what every scaffolded repository shares:

- [`@beehivejava/config`](packages/config): the Vite+ config (format, lint, staged checks and tasks) and the TypeScript configs
- [`node.yaml`](.github/workflows/node.yaml): the CI workflow, running the `lint`, `test`, `build` and `deploy` tasks. `lint` checks formatting, lint and types, and `test` runs every test from the root with `vp test`. `build` and `deploy` run the script of that name in every package that has it, and do nothing when no package does. A repository in another organisation gets no secrets through `secrets: inherit`, so it passes them all as one: `secrets: { SECRETS: ${{ toJSON(secrets) }} }`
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
  run: { tasks: { lint: "vp run codegen && effect-tsgo vp check" } }
});
```

The lint rules are the strict presets of [Ultracite](https://www.ultracite.ai) and [Effect](https://github.com/Effect-TS/tsgo), so their updates bring new rules along. [`vite.js`](packages/config/vite.js) holds the few exceptions; add one only when a rule can't be met. It also holds our own rules:

- A Worker, a package named `@<scope>/<name>-worker`, is never imported.
- Every error extends a `BaseError` of the repository, in a file `base-error.ts`. `Schema.TaggedError` and `Data.TaggedError` are refused.
- The key of a service is its package, file and class: `@scope/package/folder/file/Class`.

A rule belongs here, and not in a repository, unless it names something only that repository has.

## Tests

`vp test` runs every test in Node. A package with a `vitest.config.ts` of its own runs its tests by that instead, such as a Worker in the runtime of Workers.

Oxlint doesn't know Effect's rules by itself, so the `lint` task and the pre-commit hook start Vite+ through `effect-tsgo`, which brings an Oxlint that does. An editor and a plain `vp check` lint without those rules. A repository only needs `@effect/tsgo` in its root `package.json`.

## Commit hooks

`pnpm install` runs `vp config`, which points git at [`.vite-hooks`](.vite-hooks): the pre-commit hook runs `vp staged`, formatting and linting the staged files. In the devcontainer this happens on creation.
