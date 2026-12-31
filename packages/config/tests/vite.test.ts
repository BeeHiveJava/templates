import { addToRules, defineConfig, fmt, lint, staged, tasks } from "@beehivejava/config/vite";
import { describe, expect, it } from "vite-plus/test";

describe("defineConfig", () => {
  it("returns the shared config without overrides", () => {
    expect(defineConfig()).toStrictEqual({ fmt, lint, staged, run: { tasks } });
  });

  it("merges plain objects key by key", () => {
    const config = defineConfig({ fmt: { semi: false }, lint: { rules: { "no-console": "off" } } });

    expect(config.fmt).toStrictEqual({ ...fmt, semi: false });
    expect(config.lint?.rules?.["no-console"]).toBe("off");
    expect(config.lint?.rules?.["typescript/no-explicit-any"]).toBe("error");
    expect(config.lint?.options).toStrictEqual(lint.options);
  });

  it("replaces anything that is not a plain object", () => {
    const config = defineConfig({
      lint: { rules: { "max-params": ["error", { max: 2 }] } },
      run: { tasks: { lint: "vp run codegen && vp check" } }
    });

    expect(config.lint?.rules?.["max-params"]).toStrictEqual(["error", { max: 2 }]);
    expect(config.run?.tasks?.["lint"]).toBe("vp run codegen && vp check");
    expect(config.run?.tasks?.["dev"]).toStrictEqual(tasks["dev"]);
  });

  it("adds what the shared config lacks", () => {
    const config = defineConfig({ run: { tasks: { barrels: "vp run codegen" } } });

    expect(config.run?.tasks?.["barrels"]).toBe("vp run codegen");
    expect(config.run?.tasks?.["test"]).toBe(tasks["test"]);
  });

  it("puts lint overrides after the shared ones", () => {
    const override = { files: ["scripts/**"], rules: { "no-console": "off" as const } };

    const config = defineConfig({ lint: { overrides: [override] } });

    expect(config.lint?.overrides).toStrictEqual([
      { files: ["**/*.test.*", "**/tests/**"], rules: { "max-lines-per-function": "off" } },
      override
    ]);
  });

  it("leaves the shared config untouched", () => {
    defineConfig({ fmt: { printWidth: 80 } });

    expect(fmt.printWidth).toBe(120);
  });
});

describe("addToRules", () => {
  const relative = {
    group: ["../**", "./*/**"],
    message: "Only a file in the same folder is imported relatively: ./File.ts."
  };
  const pattern = { group: ["@app/feature"], message: "Not from here." };

  it("adds to the lists of a shared rule", () => {
    const rules = addToRules({ "no-restricted-imports": { patterns: [pattern] } });

    expect(lint.rules?.["no-restricted-imports"]).toStrictEqual(["error", { patterns: [relative] }]);
    expect(rules).toStrictEqual({ "no-restricted-imports": ["error", { patterns: [relative, pattern] }] });
  });

  it("replaces an option that is not a list", () => {
    expect(addToRules({ "max-params": { max: 2 } })).toStrictEqual({ "max-params": ["error", { max: 2 }] });
  });

  it("turns on a rule the shared config lacks", () => {
    expect(addToRules({ "max-depth": { max: 2 } })).toStrictEqual({ "max-depth": ["error", { max: 2 }] });
  });

  it("leaves the shared rule untouched", () => {
    const before = structuredClone(lint.rules);

    addToRules({ "no-restricted-imports": { patterns: [pattern] } });

    expect(lint.rules).toStrictEqual(before);
  });
});
