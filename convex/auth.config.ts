type GlobalWithProcess = { process?: { env?: Record<string, string | undefined> } };
const siteUrl = (globalThis as unknown as GlobalWithProcess).process?.env?.CONVEX_SITE_URL;

export default {
  providers: [{ domain: siteUrl, applicationID: "convex" }],
};
