"use client";

import { useSyncExternalStore } from "react";
import {
  getThemeChoice,
  setThemeChoice,
  subscribeTheme,
  THEME_OPTIONS,
} from "@/lib/theme";
import { OptionGroup } from "./OptionGroup";

export function ThemeSetting() {
  const choice = useSyncExternalStore(
    subscribeTheme,
    getThemeChoice,
    getThemeChoice,
  );

  return (
    <OptionGroup
      title="화면 밝기"
      name="theme"
      options={THEME_OPTIONS}
      value={choice}
      onChange={setThemeChoice}
    />
  );
}
