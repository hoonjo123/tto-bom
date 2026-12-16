import { buildFreeLessons } from "./freeLesson";
import type { Day } from "./plan";
import {
  isLearned,
  type NoteMap,
  type ProgressMap,
  type Review,
} from "./progress";
import { words } from "./words";

type StudyRecord = {
  day: Day;
  progress: ProgressMap;
  reviews: Review[];
  notes: NoteMap;
  today: string;
};

export type PracticeParams = {
  lesson: string | null;
  free: string | null;
  date: string | null;
  review: string | null;
  note: string | null;
};

export function getSavedNoteIds(notes: NoteMap): number[] {
  return Object.values(notes)
    .filter((note) => note.isSaved)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((note) => note.wordId);
}

export function findPracticeWordIds(
  { lesson, free, date, review, note }: PracticeParams,
  { day, progress, reviews, notes, today }: StudyRecord,
): number[] {
  if (lesson) {
    return day.finishedLessons[Number(lesson) - 1] ?? [];
  }
  if (free) {
    const target = buildFreeLessons(words, progress)[Number(free) - 1];
    return (target?.words ?? [])
      .map(({ id }) => id)
      .filter((id) => !progress[id]?.known);
  }
  if (date) {
    return Object.values(progress)
      .filter((item) => isLearned(item) && item.startedOn === date)
      .map((item) => item.wordId);
  }
  if (note) {
    return getSavedNoteIds(notes);
  }
  return review
    ? reviews
        .filter((item) => item.reviewedOn === today)
        .map((item) => item.wordId)
    : [];
}
