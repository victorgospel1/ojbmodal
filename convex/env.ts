// Reads a Convex environment variable without needing Node type definitions.
// (Convex functions run with `process.env` available at runtime.)
type GlobalWithProcess = { process?: { env?: Record<string, string | undefined> } };

export function env(name: string): string | undefined {
  return (globalThis as unknown as GlobalWithProcess).process?.env?.[name];
}
