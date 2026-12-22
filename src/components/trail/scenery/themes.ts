type Colors = {
  ground: string;
  patch: string;
  details: string[];
};

export type Theme = Colors & {
  detailPath: string;
  props: string[];
};

const GRASS =
  "M-9 6 Q-9 -4 -13 -8 Q-5 -6 -4 6Z M-3 6 Q-2 -8 0 -12 Q4 -6 3 6Z M4 6 Q6 -4 13 -8 Q9 -2 9 6Z";
const SHELL = "M-4 10 H4 L5 5 C14 0 12 -11 0 -11 C-12 -11 -14 0 -5 5Z";
const LEAF = "M-10 8 C-12 -8 4 -12 11 -9 C12 2 4 12 -10 8Z";
const PETAL = "M0 9 C-12 2 -8 -10 0 -5 C8 -10 12 2 0 9Z";
const SNOW_PILE =
  "M-16 8 C-16 -2 -8 -4 -4 -2 C0 -12 12 -8 12 0 C18 0 18 8 14 8Z";
const STAR = "M0 -11 L3 -3 L11 0 L3 3 L0 11 L-3 3 L-11 0 L-3 -3Z";

const THEMES: (Theme & { dark: Colors })[] = [
  {
    ground: "#f4f9f6",
    patch: "#e6f3ea",
    details: ["#b9dcc6", "#cbe6d5"],
    detailPath: GRASS,
    props: ["windmill", "tree", "pond", "cottage", "flowers"],
    dark: {
      ground: "#0f1f1f",
      patch: "#173029",
      details: ["#2c5644", "#264a3b"],
    },
  },
  {
    ground: "#fbf9f4",
    patch: "#f5edda",
    details: ["#f3cfc4", "#ebdcb9"],
    detailPath: SHELL,
    props: ["palm", "parasol", "sailboat", "sandcastle"],
    dark: {
      ground: "#1a1d1c",
      patch: "#2b2a22",
      details: ["#6b4c44", "#5a5038"],
    },
  },
  {
    ground: "#f3f8f5",
    patch: "#dfeee5",
    details: ["#b2d6c1", "#edd0a8"],
    detailPath: LEAF,
    props: ["pines", "mushrooms", "cabin", "log"],
    dark: {
      ground: "#0e1e1c",
      patch: "#162d26",
      details: ["#295040", "#5e4a30"],
    },
  },
  {
    ground: "#fcf8f9",
    patch: "#fbe9ee",
    details: ["#f6c9d5", "#f9dbe3"],
    detailPath: PETAL,
    props: ["cherry", "bench", "pond", "cherry", "flowers"],
    dark: {
      ground: "#1b1b22",
      patch: "#2e222b",
      details: ["#6a4351", "#553945"],
    },
  },
  {
    ground: "#f5f9fc",
    patch: "#e5eff6",
    details: ["#dbe8f1"],
    detailPath: SNOW_PILE,
    props: ["snowman", "snowpines", "igloo", "snowpines"],
    dark: {
      ground: "#101f29",
      patch: "#1c313e",
      details: ["#2c4657"],
    },
  },
  {
    ground: "#f6f6fb",
    patch: "#e8e8f6",
    details: ["#d3d3ee", "#f3dfa4"],
    detailPath: STAR,
    props: ["moon", "tent", "lamp", "campfire"],
    dark: {
      ground: "#13172a",
      patch: "#1f2340",
      details: ["#44487c", "#8c7840"],
    },
  },
];

export function getTheme(chapter: number, isDark: boolean): Theme {
  const theme = THEMES[chapter % THEMES.length];
  return isDark ? { ...theme, ...theme.dark } : theme;
}
