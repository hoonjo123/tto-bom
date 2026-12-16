export type ThemeChoice = "light" | "dark" | "system";

export const THEME_OPTIONS: { id: ThemeChoice; label: string }[] = [
  { id: "light", label: "밝게" },
  { id: "dark", label: "어둡게" },
  { id: "system", label: "기기 설정" },
];

const STORAGE_KEY = "ttobom:theme";
const DEFAULT_CHOICE: ThemeChoice = "light";
const DARK_QUERY = "(prefers-color-scheme: dark)";
const BAR_COLORS = { light: "#ffffff", dark: "#1b303d" };

export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${STORAGE_KEY}");if(t==="dark"||(t==="system"&&matchMedia("${DARK_QUERY}").matches))document.documentElement.setAttribute("data-theme","dark")}catch(e){}})()`;

const listeners = new Set<() => void>();
let choice: ThemeChoice | null = null;

function isThemeChoice(value: string | null): value is ThemeChoice {
  return THEME_OPTIONS.some(({ id }) => id === value);
}

function readChoice(): ThemeChoice {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return isThemeChoice(saved) ? saved : DEFAULT_CHOICE;
  } catch {
    return DEFAULT_CHOICE;
  }
}

export function getThemeChoice(): ThemeChoice {
  choice ??= readChoice();
  return choice;
}

export function getIsDark(): boolean {
  const current = getThemeChoice();
  return current === "system"
    ? window.matchMedia(DARK_QUERY).matches
    : current === "dark";
}

export function applyTheme() {
  const theme = getIsDark() ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", BAR_COLORS[theme]);
}

export function setThemeChoice(next: ThemeChoice) {
  choice = next;
  listeners.forEach((listener) => listener());
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    return;
  }
}

export function subscribeTheme(listener: () => void) {
  const query = window.matchMedia(DARK_QUERY);
  listeners.add(listener);
  query.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    query.removeEventListener("change", listener);
  };
}
