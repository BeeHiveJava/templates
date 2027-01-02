import type { Plugin, Rule } from "vite-plus/lint/plugins";

declare const plugin: Plugin & { readonly rules: { readonly "no-tag-comparison": Rule } };
export default plugin;
