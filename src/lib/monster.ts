import { diffDays } from "./date";
import { REVIEW_SIZE } from "./plan";
import { shuffle } from "./quiz";

export type MonsterKind = "fox" | "wolf" | "tiger";

const MONSTER_KINDS: MonsterKind[] = ["fox", "wolf", "tiger"];
const FIRST_DATE = "2026-01-01";

export const MONSTER_NAMES: Record<MonsterKind, string> = {
  fox: "여우",
  wolf: "늑대",
  tiger: "호랑이",
};

const MIN_TOMI_HP = 3;
const TOMI_HP_RATIO = 0.4;

export function getTomiMaxHp(wordCount: number): number {
  return Math.max(Math.ceil(wordCount * TOMI_HP_RATIO), MIN_TOMI_HP);
}

export function pickMonster(): MonsterKind {
  return shuffle(MONSTER_KINDS)[0];
}

export function getReviewMonster(
  date: string,
  reviewedCount: number,
): MonsterKind {
  const order =
    diffDays(FIRST_DATE, date) + Math.floor(reviewedCount / REVIEW_SIZE);
  return MONSTER_KINDS[order % MONSTER_KINDS.length];
}
