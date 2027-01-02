/** @import { ViteUserConfig } from "vite-plus" */
/** @import { OxlintConfig } from "vite-plus/lint" */

import { globSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { strict } from "@effect/tsgo/oxlint-presets";
import oxfmt from "ultracite/oxfmt";
import core from "ultracite/oxlint/core";
import vitest from "ultracite/oxlint/vitest";
import vue from "ultracite/oxlint/vue";

/** Ultracite's formatting, with wider lines and no trailing commas. */
export const fmt = {
  ...oxfmt,
  printWidth: 160,
  trailingComma: "none",
  // Generated, as the lockfiles are
  ignorePatterns: [...(oxfmt.ignorePatterns ?? []), "**/openrpc.json"]
};

const effect = {
  ...strict,
  rules: {
    ...strict.rules,
    // Ultracite takes Effect.forEach for the one of an array, and refuses its second argument
    "effecttsgo/all-of-map-to-for-each": "off",
    // Much of Effect is marked unstable, and used on purpose
    "effecttsgo/unstable-api-usage": "off",
    // The key of a service is the name of its class, as set in tsconfig/base.json
    "effecttsgo/deterministic-keys": "error"
  }
};

// Only the Oxlint that effect-tsgo starts knows Effect's rules, any other refuses the whole config (an editor, `vp check`)
const effects = process.env.EFFECT_TSGO_OXLINT_BINDING ? [effect] : [];

/**
 * Ultracite's strict presets, set up as its own Vite+ setup does, and Effect's.
 *
 * @type {OxlintConfig}
 */
export const lint = {
  extends: [core, vitest, vue, ...effects],
  jsPlugins: [fileURLToPath(import.meta.resolve("./lint/exhaustive.js"))],
  env: core.env,
  ignorePatterns: core.ignorePatterns,
  options: {
    typeAware: true,
    typeCheck: true
  },
  rules: {
    // A member added to a union has to be handled everywhere, or it does not compile
    "exhaustive/no-tag-comparison": "error",
    // A function that returns a promise is async, also without an await (typescript/promise-function-async)
    "require-await": "off",
    // TypeScript reports redeclarations, and a type and a value may share a name
    "no-redeclare": "off",
    // Takes the classes of Effect (Schema.Error) for a throw, and its fix breaks them by adding `new`
    "unicorn/throw-new-error": "off",
    // A body that does not fit on one line has braces, also when it only returns
    "arrow-body-style": "off",
    // One import per module, with the types among the values
    "import/consistent-type-specifier-style": "off",
    "import/no-duplicates": ["error", { "prefer-inline": true }]
  },
  overrides: [
    {
      files: ["**/*.test.*"],
      plugins: ["vitest"],
      rules: {
        // Vitest takes only a function or a class as a title, the rule asks for any import
        "vitest/prefer-describe-function-title": "off"
      }
    }
  ]
};

/** @type {NonNullable<ViteUserConfig["staged"]>} */
export const staged = {
  "*": "effect-tsgo vp check --fix"
};

/** @type {NonNullable<NonNullable<ViteUserConfig["run"]>["tasks"]>} */
export const tasks = {
  lint: "effect-tsgo vp check",
  test: "vp test",
  build: "vp run --if-present -F '!.' --cache build",
  dev: {
    command: "vp run -F '!.' --parallel dev",
    cache: false
  },
  // dependsOn: ["build"] expands the build twice, so chain it instead
  preview: {
    command: "vp run build && vp run -F '!.' preview",
    cache: false
  },
  deploy: {
    command: "vp run build && vp run --if-present -F '!.' deploy",
    cache: false
  }
};

/** @type {NonNullable<ViteUserConfig["test"]>} */
export const test = {
  // What a test logs shows only when it fails
  silent: "passed-only"
};

/**
 * Whether a value is an object literal, which is merged instead of replaced.
 *
 * @param {unknown} value - What to look at.
 * @returns {value is Record<string, unknown>} True for an object literal.
 */
const isPlainObject = (value) => typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype;

/**
 * Plain objects are merged key by key, everything else (arrays, strings,
 * functions) replaces what it overrides, so a lint rule or task can be
 * replaced as a whole.
 *
 * @param {unknown} base - The shared value.
 * @param {unknown} override - What replaces or extends it.
 * @returns {unknown} The merged value; neither argument changes.
 */
const merge = (base, override) => {
  if (!isPlainObject(base) || !isPlainObject(override)) {
    return override;
  }

  /** @type {Record<string, unknown>} */
  const merged = { ...base };
  for (const [key, value] of Object.entries(override)) {
    merged[key] = Object.hasOwn(base, key) ? merge(base[key], value) : value;
  }
  return merged;
};

/**
 * A package with a `vitest.config.ts` runs its tests its own way. All
 * other tests run in Node.
 *
 * @returns {ViteUserConfig} The test projects, or nothing when no package has one.
 */
const projects = () => {
  const configs = globSync("*/**/vitest.config.ts", { exclude: ["**/node_modules"] });
  if (configs.length === 0) {
    return {};
  }

  const exclude = ["**/node_modules/**", ...configs.map((config) => `${path.dirname(config)}/**`)];
  return { test: { projects: [{ extends: true, test: { name: "node", exclude } }, ...configs] } };
};

/**
 * The shared Vite+ config, extended.
 *
 * @param {ViteUserConfig} [config] - What a repository adds or replaces.
 * @returns {ViteUserConfig} The merged config.
 */
export const defineConfig = (config = {}) => {
  const overrides = [...(lint.overrides ?? []), ...(config.lint?.overrides ?? [])];
  const merged = merge(merge({ fmt, lint, staged, run: { tasks }, test }, projects()), config);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion, no-inline-comments -- a JSDoc cast: merging two configs yields a config
  return /** @type {ViteUserConfig} */ (merge(merged, { lint: { overrides } }));
};
