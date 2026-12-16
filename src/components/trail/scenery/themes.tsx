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

export type Theme = {
  ground: string;
  patch: string;
  path: string;
  edge: string;
  details: string[];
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

const THEMES: Theme[] = [
  {
    ground: "#dcf3e4",
    patch: "#c8ebd4",
    path: "#ffffff",
    edge: "#a8d9bd",
    details: ["#93d2ad", "#a9dcbd"],
    detailPath: GRASS,
    props: [Windmill, Tree, Pond, Cottage, Flowers],
  },
  {
    ground: "#fcf0d6",
    patch: "#f6e3b9",
    path: "#fffdf7",
    edge: "#e8cd94",
    details: ["#ffb9ac", "#ffffff"],
    detailPath: SHELL,
    props: [PalmTree, Parasol, Sailboat, SandCastle],
  },
  {
    ground: "#cfead9",
    patch: "#b9dfc8",
    path: "#fbf3e4",
    edge: "#c9ab84",
    details: ["#86c6a2", "#f3bd7c"],
    detailPath: LEAF,
    props: [PineTrees, Mushrooms, Cabin, Log],
  },
  {
    ground: "#fdebf0",
    patch: "#fbdbe4",
    path: "#ffffff",
    edge: "#f3b9ca",
    details: ["#f9afc3", "#ffffff"],
    detailPath: PETAL,
    props: [CherryTree, Bench, Pond, CherryTree, Flowers],
  },
  {
    ground: "#e4f2fa",
    patch: "#ffffff",
    path: "#f9fdff",
    edge: "#a9cfe2",
    details: ["#ffffff"],
    detailPath: SNOW_PILE,
    props: [Snowman, SnowyPines, Igloo, SnowyPines],
  },
  {
    ground: "#dddff7",
    patch: "#cfd1f1",
    path: "#fbfaff",
    edge: "#aaaedd",
    details: ["#ffffff", "#ffe08a"],
    detailPath: STAR,
    props: [Moon, Tent, StreetLamp, Campfire],
  },
];

export function getTheme(chapter: number): Theme {
  return THEMES[chapter % THEMES.length];
}
