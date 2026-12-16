"use client";

import { useEffect } from "react";
import { applyTheme, subscribeTheme } from "@/lib/theme";

export function ThemeSync() {
  useEffect(() => {
    applyTheme();
    return subscribeTheme(applyTheme);
  }, []);

  return null;
}
