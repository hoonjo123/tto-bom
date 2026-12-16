import { isLearned, type ProgressMap } from "./progress";
import type { Word } from "./words";

const FREE_LESSON_SIZE = 5;

export type FreeLesson = {
  number: number;
  words: Word[];
  unseenWords: Word[];
};

export function buildFreeLessons(
  words: Word[],
  progress: ProgressMap,
): FreeLesson[] {
  return Array.from(
    { length: Math.ceil(words.length / FREE_LESSON_SIZE) },
    (_, index) => {
      const lessonWords = words.slice(
        index * FREE_LESSON_SIZE,
        (index + 1) * FREE_LESSON_SIZE,
      );
      return {
        number: index + 1,
        words: lessonWords,
        unseenWords: lessonWords.filter(
          ({ id }) => !progress[id]?.known && !isLearned(progress[id]),
        ),
      };
    },
  );
}
