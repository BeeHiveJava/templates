/** @import { ViteUserConfig } from "vite-plus" */
/** @import { OxfmtConfig } from "vite-plus/fmt" */
/** @import { OxlintConfig } from "vite-plus/lint" */

import core from "ultracite/oxlint/core";
import vitest from "ultracite/oxlint/vitest";
import vue from "ultracite/oxlint/vue";

/** @type {OxfmtConfig} */
export const fmt = {
  printWidth: 120,
  trailingComma: "none"
};

/**
 * Ultracite's strict presets, set up as its own Vite+ setup does.
 *
 * @type {OxlintConfig}
 */
export const lint = {
  extends: [core, vitest, vue],
  env: core.env,
  ignorePatterns: core.ignorePatterns,
  options: {
    typeAware: true,
    typeCheck: true
  },
  rules: {
    // A file is named after what it exports
    "unicorn/filename-case": ["error", { cases: { camelCase: true, pascalCase: true } }],
    // An early exit fits on one line
    curly: ["error", "multi-line"],
    // A method that an interface or a base class asks for may not need `this`
    "class-methods-use-this": ["error", { ignoreClassesWithImplements: "all", ignoreOverrideMethods: true }],
    // A function that returns a promise is async, also without an await (typescript/promise-function-async)
    "require-await": "off",
    // TypeScript reports redeclarations, and a type and a value may share a name
    "no-redeclare": "off",
    // Flags of an API are combined bit by bit
    "no-bitwise": "off",

    // Not in the presets
    "import/no-relative-parent-imports": "error",
    "max-params": ["error", { max: 4 }]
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
  "*": "vp check --fix"
};

/** @type {NonNullable<NonNullable<ViteUserConfig["run"]>["tasks"]>} */
export const tasks = {
  lint: "vp check",
  typecheck: "vp run -F '!.' --cache typecheck",
  test: "vp run -F '!.' --cache test",
  build: "vp run -F '!.' --cache build",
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
    command: "vp run build && vp run -F '!.' deploy",
    cache: false
  }
};

/**
 * Whether a value is an object literal, which is merged instead of replaced.
 *
 * @param {unknown} value - What to look at.
 * @returns {value is Record<string, unknown>} True for an object literal.
 */
const isPlainObject = (value) =>
  typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype;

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
  if (!isPlainObject(base) || !isPlainObject(override)) return override;

  /** @type {Record<string, unknown>} */
  const merged = { ...base };
  for (const [key, value] of Object.entries(override)) {
    merged[key] = Object.hasOwn(base, key) ? merge(base[key], value) : value;
  }
  return merged;
};

/**
 * The shared Vite+ config, extended.
 *
 * @param {ViteUserConfig} [config] - What a repository adds or replaces.
 * @returns {ViteUserConfig} The merged config.
 */
export const defineConfig = (config = {}) => {
  const overrides = [...(lint.overrides ?? []), ...(config.lint?.overrides ?? [])];
  const merged = merge({ fmt, lint, staged, run: { tasks } }, config);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion, no-inline-comments -- a JSDoc cast: merging two configs yields a config
  return /** @type {ViteUserConfig} */ (merge(merged, { lint: { overrides } }));
};
