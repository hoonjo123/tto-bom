import { addDays, diffDays } from "./date";
import {
  isDue,
  isLearned,
  type Progress,
  type ProgressMap,
  type Review,
} from "./progress";
import type { Word } from "./words";

export type PlanDays = 15 | 30 | 45 | 60 | 90;

export type StudyMode = "plan" | "free";

export type Plan = {
  mode: StudyMode;
  baseDays: PlanDays;
  totalDays: number;
  newDays: number;
  dailyWords: number;
  startDate: string;
  updatedAt: string;
};

export const PLAN_OPTIONS: { days: PlanDays; name: string }[] = [
  { days: 15, name: "빠른 걸음" },
  { days: 30, name: "보통 걸음" },
  { days: 45, name: "느긋한 걸음" },
  { days: 60, name: "가벼운 걸음" },
  { days: 90, name: "꾸준한 걸음" },
];

export const DEFAULT_PLAN_DAYS: PlanDays = 30;

export const LESSON_SIZE = 5;
export const REVIEW_SIZE = 12;
export const NOTE_PRACTICE_SIZE = 10;

const NEW_WORD_RATIO = 0.8;
const OVERLOAD_RATIO = 1.5;
const MINUTES_PER_NEW_WORD = 1.15;

export function createPlan(
  baseDays: PlanDays,
  wordCount: number,
  today: string,
  now: Date,
): Plan {
  const newDays = Math.round(baseDays * NEW_WORD_RATIO);
  return {
    mode: "plan",
    baseDays,
    totalDays: baseDays,
    newDays,
    dailyWords: Math.max(Math.ceil(wordCount / newDays), 1),
    startDate: today,
    updatedAt: now.toISOString(),
  };
}

export function extendPlan(
  plan: Plan,
  unseenCount: number,
  today: string,
  now: Date,
): Plan {
  const passedDays = diffDays(plan.startDate, today);
  const newDays = passedDays + Math.ceil(unseenCount / plan.dailyWords);
  return {
    ...plan,
    newDays,
    totalDays: newDays + plan.totalDays - plan.newDays,
    updatedAt: now.toISOString(),
  };
}

export function getArrivalDate(plan: Plan): string {
  return addDays(plan.startDate, plan.totalDays - 1);
}

export function estimateMinutes(dailyWords: number): number {
  return Math.max(Math.round((dailyWords * MINUTES_PER_NEW_WORD) / 5) * 5, 5);
}

export function getUnseenWords(words: Word[], progress: ProgressMap): Word[] {
  return words.filter(
    ({ id }) => !progress[id]?.known && !isLearned(progress[id]),
  );
}

function splitLessons(count: number): number[] {
  const sizes: number[] = [];
  let rest = count;
  while (rest > 0) {
    const lessons = Math.max(Math.round(rest / LESSON_SIZE), 1);
    const size = Math.ceil(rest / lessons);
    sizes.push(size);
    rest -= size;
  }
  return sizes;
}

function groupFinishedLessons(learnedToday: Progress[]): number[][] {
  const groups = new Map<string, number[]>();
  learnedToday.forEach(({ wordId, updatedAt }) =>
    groups.set(updatedAt, [...(groups.get(updatedAt) ?? []), wordId]),
  );
  return [...groups]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, wordIds]) => wordIds);
}

export function buildDay(
  plan: Plan,
  words: Word[],
  progress: ProgressMap,
  reviews: Review[],
  today: string,
) {
  const day = Math.max(diffDays(plan.startDate, today) + 1, 1);
  const unseen = getUnseenWords(words, progress);
  const learnedToday = Object.values(progress).filter(
    (item) => isLearned(item) && item.startedOn === today,
  );
  const isOverdue = day > plan.totalDays;
  const daysLeft = day <= plan.newDays ? plan.newDays - day + 1 : plan.totalDays - day + 1;
  const target = isOverdue
    ? plan.dailyWords
    : Math.ceil((unseen.length + learnedToday.length) / daysLeft);
  const remaining = Math.min(Math.max(target - learnedToday.length, 0), unseen.length);
  const upcomingLessons = splitLessons(remaining);
  const nextLessonSize = upcomingLessons[0] ?? Math.min(LESSON_SIZE, unseen.length);

  const wordById = new Map(words.map((word) => [word.id, word]));
  const dueWords = Object.values(progress)
    .filter((item) => isDue(item, today))
    .sort((a, b) => a.nextReview.localeCompare(b.nextReview) || a.wordId - b.wordId)
    .flatMap((item) => wordById.get(item.wordId) ?? []);

  return {
    day,
    unseenCount: unseen.length,
    target: learnedToday.length + remaining,
    finishedLessons: groupFinishedLessons(learnedToday),
    upcomingLessons,
    nextLessonWords: unseen.slice(0, nextLessonSize),
    dueWords,
    reviewedToday: reviews.filter((item) => item.reviewedOn === today).length,
    isOverloaded:
      unseen.length > 0 && (isOverdue || target > plan.dailyWords * OVERLOAD_RATIO),
  };
}

export type Day = ReturnType<typeof buildDay>;
