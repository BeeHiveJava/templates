/**
 * What every Worker starts from: today's runtime with the APIs of Node, no
 * address on the internet, and its logs, traces and issues kept.
 */
export declare const worker: {
  readonly compatibilityDate: string;
  readonly compatibilityFlags: ["nodejs_compat"];
  readonly workersDev: false;
  readonly previewUrls: false;
  readonly observability: {
    readonly enabled: true;
    readonly logs: { readonly enabled: true };
    readonly traces: { readonly enabled: true };
    readonly issues: { readonly enabled: true };
  };
};
