import { definePlugin, defineRule } from "vite-plus/lint/plugins";

/** @import { ESTree } from "vite-plus/lint/plugins" */

const tags = new Set(["_tag", "kind"]);
const equalities = new Set(["===", "!==", "==", "!="]);

/**
 * Whether an expression reads what tells the members of a union apart: `row.kind`, `kind`.
 *
 * @param {ESTree.Node} node - The side of a comparison.
 * @returns {boolean} True for a tag.
 */
const isTag = (node) => {
  if (node.type === "ChainExpression") {
    return isTag(node.expression);
  }
  if (node.type === "MemberExpression") {
    return node.property.type === "Identifier" && tags.has(node.property.name);
  }
  return node.type === "Identifier" && tags.has(node.name);
};

/**
 * Whether an expression is a piece of text, written out.
 *
 * @param {ESTree.Node} node - The side of a comparison.
 * @returns {boolean} True for a string literal.
 */
const isText = (node) => node.type === "Literal" && typeof node.value === "string";

const noTagComparison = defineRule({
  meta: {
    type: "problem",
    docs: { description: "Refuse comparing a tag with a text, as whatever is added to the union later falls into the other branch unnoticed." },
    messages: {
      compared:
        "A new member of this union would end up in the other branch unnoticed. Handle each one: `match` of the union, a `Record` by tag, or a `switch`."
    }
  },
  create: (context) => ({
    BinaryExpression: (node) => {
      const { left, operator, right } = node;
      if (equalities.has(operator) && ((isTag(left) && isText(right)) || (isText(left) && isTag(right)))) {
        context.report({ node, messageId: "compared" });
      }
    }
  })
});

export default definePlugin({
  meta: { name: "exhaustive" },
  rules: { "no-tag-comparison": noTagComparison }
});
