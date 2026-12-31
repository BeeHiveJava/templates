import type { ViteUserConfig } from "vite-plus";
import type { OxfmtConfig } from "vite-plus/fmt";
import type { OxlintConfig } from "vite-plus/lint";

export declare const fmt: OxfmtConfig;
export declare const lint: OxlintConfig;
export declare const staged: NonNullable<ViteUserConfig["staged"]>;
export declare const tasks: NonNullable<NonNullable<ViteUserConfig["run"]>["tasks"]>;

type Rules = NonNullable<OxlintConfig["rules"]>;
type OptionsOf<Rule> = Rule extends [unknown, ...infer Options] ? Partial<Extract<Options[number], object>> : never;

/**
 * The shared rules named in `additions`, with those options added: a list goes
 * after the shared one, anything else replaces what it overrides.
 */
export declare function addToRules(additions: { [Name in keyof Rules]?: OptionsOf<Rules[Name]> }): Rules;

/**
 * The shared Vite+ config, extended with `config`: plain objects are merged
 * key by key, `lint.overrides` go after the shared ones, anything else replaces
 * what it overrides.
 */
export declare function defineConfig(config?: ViteUserConfig): ViteUserConfig;
