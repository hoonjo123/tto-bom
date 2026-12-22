import { isLearned, type ProgressMap, type Review } from "./progress";
import { shuffle } from "./quiz";

type StudyRecord = {
  progress: ProgressMap;
  reviews: Review[];
  today: string;
};

export type ParkWords = {
  todayIds: number[];
  olderIds: number[];
};

export function findParkWords({
  progress,
  reviews,
  today,
}: StudyRecord): ParkWords {
  const reviewedIds = new Set(
    reviews
      .filter(({ reviewedOn }) => reviewedOn === today)
      .map(({ wordId }) => wordId),
  );
  const learned = Object.values(progress).filter(isLearned);
  const isToday = ({ wordId, startedOn }: (typeof learned)[number]) =>
    startedOn === today || reviewedIds.has(wordId);
  return {
    todayIds: learned.filter(isToday).map(({ wordId }) => wordId),
    olderIds: learned
      .filter((item) => !isToday(item))
      .map(({ wordId }) => wordId),
  };
}

export function pickParkWordId(
  { todayIds, olderIds }: ParkWords,
  recalledIds: number[],
  missedIds: number[],
): number | null {
  const isFresh = (id: number) =>
    !recalledIds.includes(id) && !missedIds.includes(id);
  return (
    shuffle(todayIds.filter(isFresh)).at(0) ??
    missedIds.at(0) ??
    shuffle(olderIds.filter(isFresh)).at(0) ??
    null
  );
}
