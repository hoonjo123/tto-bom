import { TOMI_LOOK, type RabbitLook } from "./rabbitSkin";

export const LOOKS = {
  tomi: TOMI_LOOK,
  dad: { fur: "#e6c39b", ears: "up", shirt: "#6f9fd0", isSmiling: true },
  mom: {
    fur: "#fdf1de",
    ears: "folded",
    dress: "#f2988c",
    ribbon: "#f2b94f",
    isSmiling: true,
  },
  boy: { fur: "#e6c39b", ears: "up", shirt: "#f6cb59" },
  girl: {
    fur: "#fdf1de",
    ears: "mixed",
    dress: "#8ed2ba",
    ribbon: "#f391a5",
  },
  tealBoy: { fur: "#c99f78", ears: "mixed", shirt: "#57b0ae" },
  skyGirl: {
    fur: "#d9dae2",
    ears: "up",
    dress: "#8fc1ea",
    ribbon: "#ffffff",
  },
  grayMan: {
    fur: "#c9cbd6",
    ears: "up",
    shirt: "#5d7299",
    hasGlasses: true,
  },
  lilacLady: {
    fur: "#fbe6e4",
    ears: "up",
    dress: "#bfa3dc",
    ribbon: "#8d72b8",
    isSmiling: true,
  },
  grandpa: {
    fur: "#eeeae6",
    ears: "folded",
    shirt: "#b58a63",
    hasGlasses: true,
    isSmiling: true,
  },
  grandma: {
    fur: "#f7f1ea",
    ears: "folded",
    dress: "#b7768f",
    scarf: "#f0d7b0",
    isSmiling: true,
  },
  hatLady: {
    fur: "#d7ae85",
    ears: "folded",
    dress: "#f7d774",
    hat: "#ef8f80",
  },
  barista: {
    fur: "#b98e6d",
    ears: "up",
    shirt: "#fff8ec",
    scarf: "#4f9c7d",
    isSmiling: true,
  },
} satisfies Record<string, RabbitLook>;

export type LookName = keyof typeof LOOKS;
