import { useSyncExternalStore } from "react";
import { getIsDark, subscribeTheme } from "@/lib/theme";

export function useIsDark(): boolean {
  return useSyncExternalStore(subscribeTheme, getIsDark, () => false);
}
