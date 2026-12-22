import type { CSSProperties } from "react";
import type { Word } from "@/lib/words";

export function getWordStyle({ word }: Word): CSSProperties {
  const length = Math.max(...word.split(/[\s-]/).map((part) => part.length));
  return { "--length": length } as CSSProperties;
}
