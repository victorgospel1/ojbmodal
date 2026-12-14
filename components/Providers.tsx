"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { ConvexReactClient, usePreloadedQuery, type Preloaded } from "convex/react";
import { ConvexAuthProvider } from "@convex-dev/auth/react";
import type { api } from "@/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import { StoreProvider } from "@/lib/store";
import { MotionProvider } from "./motion";

export type Settings = FunctionReturnType<typeof api.settings.get>;
const SettingsCtx = createContext<Settings | null>(null);
export const useSettings = () => {
  const v = useContext(SettingsCtx);
  if (!v) throw new Error("useSettings outside provider");
  return v;
};

function SettingsGate({ preloaded, children }: { preloaded: Preloaded<typeof api.settings.get>; children: ReactNode }) {
  const settings = usePreloadedQuery(preloaded);
  return <SettingsCtx.Provider value={settings}>{children}</SettingsCtx.Provider>;
}

export default function Providers({
  preloadedSettings,
  children,
}: {
  preloadedSettings: Preloaded<typeof api.settings.get>;
  children: ReactNode;
}) {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  const client = useMemo(() => (url ? new ConvexReactClient(url) : null), [url]);
  if (!client) {
    return (
      <div className="mx-auto max-w-md p-8 text-center text-sm">
        <h1 className="mb-2 text-lg font-semibold">Setup needed</h1>
        <p className="text-muted">
          NEXT_PUBLIC_CONVEX_URL is not set. Run <code>npx convex dev</code> and copy the URL into <code>.env.local</code>.
        </p>
      </div>
    );
  }
  return (
    <ConvexAuthProvider client={client}>
      <SettingsGate preloaded={preloadedSettings}>
        <StoreProvider>
          <MotionProvider>{children}</MotionProvider>
        </StoreProvider>
      </SettingsGate>
    </ConvexAuthProvider>
  );
}
