import { addDays, toDateKey } from "./date";

export type Progress = {
  wordId: number;
  stage: number;
  known: boolean;
  startedOn: string;
  nextReview: string;
  updatedAt: string;
};

export type ProgressMap = Record<number, Progress>;

export type Review = {
  wordId: number;
  reviewedOn: string;
};

export type Note = {
  wordId: number;
  isSaved: boolean;
  updatedAt: string;
};

export type NoteMap = Record<number, Note>;

export const MASTERED_STAGE = 5;

const DAYS_UNTIL_REVIEW = [0, 1, 2, 4, 7, 0];

export function isLearned(item: Progress | undefined): item is Progress {
  return item !== undefined && !item.known && item.stage > 0;
}

export function isMastered(item: Progress | undefined): boolean {
  return isLearned(item) && item.stage >= MASTERED_STAGE;
}

export function isDue(item: Progress, today: string): boolean {
  return isLearned(item) && !isMastered(item) && item.nextReview <= today;
}

function atStage(
  wordId: number,
  stage: number,
  startedOn: string,
  now: Date,
): Progress {
  return {
    wordId,
    stage,
    known: false,
    startedOn,
    nextReview: addDays(toDateKey(now), DAYS_UNTIL_REVIEW[stage]),
    updatedAt: now.toISOString(),
  };
}

export function learn(wordId: number, now: Date): Progress {
  return atStage(wordId, 1, toDateKey(now), now);
}

export function review(item: Progress, isCorrect: boolean, now: Date): Progress {
  const stage = isCorrect ? Math.min(item.stage + 1, MASTERED_STAGE) : 1;
  return atStage(item.wordId, stage, item.startedOn, now);
}

export function setKnown(wordId: number, known: boolean, now: Date): Progress {
  return { ...atStage(wordId, 0, toDateKey(now), now), known };
}

export function getStats(progress: ProgressMap, reviews: Review[]) {
  const items = Object.values(progress);
  const learned = items.filter(isLearned);
  const studyDates = new Set([
    ...learned.map((item) => item.startedOn),
    ...reviews.map((item) => item.reviewedOn),
  ]);
  return {
    learned: learned.length,
    known: items.filter((item) => item.known).length,
    studyDates,
  };
}
