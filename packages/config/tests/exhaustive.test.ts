import exhaustive from "@beehivejava/config/lint/exhaustive";
import { RuleTester } from "vite-plus/lint/plugins-dev";
import { describe, expect, it } from "vite-plus/test";

const rule = exhaustive.rules["no-tag-comparison"];
const errors = [{ messageId: "compared" }];

describe("no-tag-comparison", () => {
  it("refuses a tag that is compared with a text", () => {
    const invalid = [
      { code: 'const sound = row.kind === "bee" ? "buzz" : "hum";', errors },
      { code: 'if (failure._tag !== "HiveEmptyError") { leave(); }', errors },
      { code: 'const isBee = "bee" === kind;', errors },
      { code: 'const isBee = row?.kind === "bee";', errors }
    ];

    expect(() => {
      new RuleTester().run("no-tag-comparison", rule, { valid: [], invalid });
    }).not.toThrow();
  });

  it("allows what handles each member, and any other comparison", () => {
    const valid = [
      'switch (row.kind) { case "bee": break; }',
      "const sound = sounds[row.kind];",
      "const isSame = one.kind === other.kind;",
      'const isQueen = row.name === "queen";'
    ];

    expect(() => {
      new RuleTester().run("no-tag-comparison", rule, { valid, invalid: [] });
    }).not.toThrow();
  });

  it("would tell when the rule misses something", () => {
    const invalid = [{ code: 'const isQueen = row.name === "queen";', errors }];

    expect(() => {
      new RuleTester().run("no-tag-comparison", rule, { valid: [], invalid });
    }).toThrow("Should have 1 error");
  });
});
