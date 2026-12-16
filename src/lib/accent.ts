export const ACCENTS = [
  { id: "en-US", label: "미국" },
  { id: "en-GB", label: "영국" },
  { id: "en-AU", label: "호주" },
] as const;

export type Accent = (typeof ACCENTS)[number]["id"];
export type AccentChoice = Accent | "mixed";

const STORAGE_KEY = "ttobom:accent";
const DEFAULT_CHOICE: AccentChoice = "en-US";

const listeners = new Set<() => void>();
let choice: AccentChoice | null = null;

function isAccentChoice(value: string | null): value is AccentChoice {
  return value === "mixed" || ACCENTS.some(({ id }) => id === value);
}

function readChoice(): AccentChoice {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return isAccentChoice(saved) ? saved : DEFAULT_CHOICE;
  } catch {
    return DEFAULT_CHOICE;
  }
}

export function getAccentChoice(): AccentChoice {
  choice ??= readChoice();
  return choice;
}

export function setAccentChoice(next: AccentChoice) {
  choice = next;
  listeners.forEach((listener) => listener());
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    return;
  }
}

export function subscribeAccentChoice(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
