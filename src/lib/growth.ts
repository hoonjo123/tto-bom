import type { ProgressMap, Review } from "./progress";
import { isLearned } from "./progress";

export type GrowthStage = "baby" | "kid" | "teen" | "adult" | "master";

export const EXP_PER_WORD = 10;
export const EXP_PER_REVIEW = 5;

export const GROWTH_STAGES: { id: GrowthStage; name: string; exp: number }[] = [
  { id: "baby", name: "아기 또미", exp: 0 },
  { id: "kid", name: "꼬마 또미", exp: 300 },
  { id: "teen", name: "청소년 또미", exp: 2000 },
  { id: "adult", name: "어른 또미", exp: 5500 },
  { id: "master", name: "박사 또미", exp: 9000 },
];

export function getExp(progress: ProgressMap, reviews: Review[]): number {
  const learnedCount = Object.values(progress).filter(isLearned).length;
  return learnedCount * EXP_PER_WORD + reviews.length * EXP_PER_REVIEW;
}

export function getGrowth(exp: number) {
  const index = GROWTH_STAGES.findLastIndex((stage) => exp >= stage.exp);
  const current = GROWTH_STAGES[index];
  const next = GROWTH_STAGES.at(index + 1) ?? null;
  return {
    current,
    next,
    percent: next
      ? ((exp - current.exp) / (next.exp - current.exp)) * 100
      : 100,
  };
}
