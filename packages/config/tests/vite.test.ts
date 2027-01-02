import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { defineConfig, fmt, lint, staged, tasks, test } from "@beehivejava/config/vite";
import { describe, expect, it, onTestFinished, vi } from "vite-plus/test";

describe("defineConfig", () => {
  it("returns the shared config without overrides", () => {
    expect(defineConfig()).toStrictEqual({ fmt, lint, staged, run: { tasks }, test });
  });

  it("merges plain objects key by key", () => {
    const config = defineConfig({
      fmt: { semi: false },
      lint: { rules: { "no-console": "off" } }
    });

    expect(config.fmt).toStrictEqual({ ...fmt, semi: false });
    expect(config.lint?.rules?.["no-console"]).toBe("off");
    expect(config.lint?.rules?.["require-await"]).toBe("off");
    expect(config.lint?.extends).toStrictEqual(lint.extends);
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
    const config = defineConfig({
      run: { tasks: { barrels: "vp run codegen" } }
    });

    expect(config.run?.tasks?.["barrels"]).toBe("vp run codegen");
    expect(config.run?.tasks?.["test"]).toBe(tasks["test"]);
  });

  it("puts lint overrides after the shared ones", () => {
    const override = {
      files: ["scripts/**"],
      rules: { "no-console": "off" as const }
    };

    const config = defineConfig({ lint: { overrides: [override] } });

    expect(config.lint?.overrides).toStrictEqual([...(lint.overrides ?? []), override]);
  });

  it("leaves the shared config untouched", () => {
    defineConfig({ fmt: { printWidth: 100 } });

    expect(fmt.printWidth).toBe(160);
  });

  it("runs the tests of a package with its own vitest.config.ts by that", () => {
    const root = mkdtempSync(path.join(tmpdir(), "config-"));
    const cwd = vi.spyOn(process, "cwd").mockReturnValue(root);
    onTestFinished(() => {
      cwd.mockRestore();
      rmSync(root, { recursive: true });
    });
    mkdirSync(path.join(root, "apps/web"), { recursive: true });
    writeFileSync(path.join(root, "apps/web/vitest.config.ts"), "");

    const config = defineConfig();

    expect(config.test?.silent).toBe("passed-only");
    expect(config.test?.projects).toStrictEqual([
      { extends: true, test: { name: "node", exclude: ["**/node_modules/**", "apps/web/**"] } },
      "apps/web/vitest.config.ts"
    ]);
  });
});
