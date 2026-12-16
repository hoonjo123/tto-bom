import type { ComponentType } from "react";
import {
  Bench,
  Cabin,
  Campfire,
  Cottage,
  Igloo,
  Log,
  Moon,
  Parasol,
  Sailboat,
  SandCastle,
  Snowman,
  StreetLamp,
  Tent,
  Windmill,
} from "./Landmarks";
import {
  CherryTree,
  Flowers,
  Mushrooms,
  PalmTree,
  PineTrees,
  Pond,
  SnowyPines,
  Tree,
} from "./Nature";

type Colors = {
  ground: string;
  patch: string;
  path: string;
  edge: string;
  details: string[];
};

export type Theme = Colors & {
  detailPath: string;
  props: ComponentType[];
};

const GRASS =
  "M-9 6 Q-9 -4 -13 -8 Q-5 -6 -4 6Z M-3 6 Q-2 -8 0 -12 Q4 -6 3 6Z M4 6 Q6 -4 13 -8 Q9 -2 9 6Z";
const SHELL = "M-4 10 H4 L5 5 C14 0 12 -11 0 -11 C-12 -11 -14 0 -5 5Z";
const LEAF = "M-10 8 C-12 -8 4 -12 11 -9 C12 2 4 12 -10 8Z";
const PETAL = "M0 9 C-12 2 -8 -10 0 -5 C8 -10 12 2 0 9Z";
const SNOW_PILE = "M-16 8 C-16 -2 -8 -4 -4 -2 C0 -12 12 -8 12 0 C18 0 18 8 14 8Z";
const STAR = "M0 -11 L3 -3 L11 0 L3 3 L0 11 L-3 3 L-11 0 L-3 -3Z";

const THEMES: (Theme & { dark: Colors })[] = [
  {
    ground: "#dcf3e4",
    patch: "#c8ebd4",
    path: "#ffffff",
    edge: "#a8d9bd",
    details: ["#93d2ad", "#a9dcbd"],
    detailPath: GRASS,
    props: [Windmill, Tree, Pond, Cottage, Flowers],
    dark: {
      ground: "#1c3a2f",
      patch: "#254a3b",
      path: "#3b5a4d",
      edge: "#2a4a3c",
      details: ["#3f7a5c", "#34664d"],
    },
  },
  {
    ground: "#fcf0d6",
    patch: "#f6e3b9",
    path: "#fffdf7",
    edge: "#e8cd94",
    details: ["#ffb9ac", "#ffffff"],
    detailPath: SHELL,
    props: [PalmTree, Parasol, Sailboat, SandCastle],
    dark: {
      ground: "#3d3423",
      patch: "#4d422c",
      path: "#62563c",
      edge: "#4c4029",
      details: ["#9a6257", "#8a7c5c"],
    },
  },
  {
    ground: "#cfead9",
    patch: "#b9dfc8",
    path: "#fbf3e4",
    edge: "#c9ab84",
    details: ["#86c6a2", "#f3bd7c"],
    detailPath: LEAF,
    props: [PineTrees, Mushrooms, Cabin, Log],
    dark: {
      ground: "#18332a",
      patch: "#214336",
      path: "#4d4635",
      edge: "#3a3325",
      details: ["#34694f", "#8a6234"],
    },
  },
  {
    ground: "#fdebf0",
    patch: "#fbdbe4",
    path: "#ffffff",
    edge: "#f3b9ca",
    details: ["#f9afc3", "#ffffff"],
    detailPath: PETAL,
    props: [CherryTree, Bench, Pond, CherryTree, Flowers],
    dark: {
      ground: "#3c2933",
      patch: "#4c3440",
      path: "#634654",
      edge: "#4d3340",
      details: ["#8f5066", "#a98793"],
    },
  },
  {
    ground: "#e4f2fa",
    patch: "#ffffff",
    path: "#f9fdff",
    edge: "#a9cfe2",
    details: ["#ffffff"],
    detailPath: SNOW_PILE,
    props: [Snowman, SnowyPines, Igloo, SnowyPines],
    dark: {
      ground: "#223642",
      patch: "#304a59",
      path: "#4a6272",
      edge: "#344c5b",
      details: ["#5b7686"],
    },
  },
  {
    ground: "#dddff7",
    patch: "#cfd1f1",
    path: "#fbfaff",
    edge: "#aaaedd",
    details: ["#ffffff", "#ffe08a"],
    detailPath: STAR,
    props: [Moon, Tent, StreetLamp, Campfire],
    dark: {
      ground: "#23254a",
      patch: "#2e3160",
      path: "#474b80",
      edge: "#35386a",
      details: ["#9a9edb", "#d8b85c"],
    },
  },
];

export function getTheme(chapter: number, isDark: boolean): Theme {
  const theme = THEMES[chapter % THEMES.length];
  return isDark ? { ...theme, ...theme.dark } : theme;
}
