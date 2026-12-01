"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// Matches SSR during hydration; true for subsequent client renders and mounts.
export function useIsClient() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
