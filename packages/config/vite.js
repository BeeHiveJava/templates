/** @import { ViteUserConfig } from "vite-plus" */
/** @import { OxlintConfig } from "vite-plus/lint" */

import { globSync } from "node:fs";
import path from "node:path";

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
  // A test writes it, and compares it to the letter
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
    // The key of a service follows from its package, file and class, so no two are the same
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
  env: core.env,
  ignorePatterns: core.ignorePatterns,
  options: {
    typeAware: true,
    typeCheck: true
  },
  rules: {
    // A function that returns a promise is async, also without an await (typescript/promise-function-async)
    "require-await": "off",
    // TypeScript reports redeclarations, and a type and a value may share a name
    "no-redeclare": "off",
    "no-restricted-imports": [
      "error",
      { patterns: [{ group: ["@*/*-worker", "@*/*-worker/**"], message: "A Worker is never imported. Call it through its contract." }] }
    ],
    "no-restricted-properties": [
      "error",
      { object: "Schema", property: "TaggedError", message: "Extend the BaseError of this repository." },
      { object: "Data", property: "TaggedError", message: "Extend the BaseError of this repository." }
    ]
  },
  overrides: [
    {
      files: ["**/*.test.*"],
      plugins: ["vitest"],
      rules: {
        // Vitest takes only a function or a class as a title, the rule asks for any import
        "vitest/prefer-describe-function-title": "off"
      }
    },
    {
      files: ["**/base-error.ts"],
      rules: {
        // Its fix puts `new` before Schema.Error, which breaks the class
        "unicorn/throw-new-error": "off"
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
 * A package with a `vitest.config.ts` runs its tests its own way, such as in
 * the runtime of Workers. All other tests run in Node.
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
  const merged = merge({ fmt, lint, staged, run: { tasks }, ...projects() }, config);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion, no-inline-comments -- a JSDoc cast: merging two configs yields a config
  return /** @type {ViteUserConfig} */ (merge(merged, { lint: { overrides } }));
};
