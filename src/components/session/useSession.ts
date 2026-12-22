import { useState } from "react";
import {
  isGraded,
  removeWord,
  replaceListening,
  retry,
  type Question,
} from "@/lib/quiz";
import type { Word } from "@/lib/words";

export function useSession(createQuestions: () => Question[]) {
  const [questions, setQuestions] = useState(createQuestions);
  const [solvedCount, setSolvedCount] = useState(0);
  const [missCount, setMissCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [seenWords, setSeenWords] = useState<Word[]>([]);
  const [mistakes, setMistakes] = useState<ReadonlySet<number>>(new Set());

  const current = questions[0];

  const remember = () => {
    if (current.kind === "match") {
      return;
    }
    const { word } = current;
    setSeenWords((words) => [
      ...words.filter(({ id }) => id !== word.id),
      word,
    ]);
  };

  const solve = () => {
    remember();
    if (isGraded(current)) {
      setStreak((count) => count + 1);
    }
    setQuestions((items) => items.slice(1));
    setSolvedCount((count) => count + 1);
  };

  const fail = () => {
    remember();
    if (isGraded(current)) {
      setMistakes((ids) => new Set(ids).add(current.word.id));
    }
    setMissCount((count) => count + 1);
    setStreak(0);
    setQuestions(([first, ...rest]) => [...rest, retry(first)]);
  };

  return {
    current: current as Question | undefined,
    solvedCount,
    totalCount: solvedCount + questions.length,
    missCount,
    streak,
    seenWords,
    mistakes,
    solve,
    fail,
    skipWord: (wordId: number) => {
      setQuestions((items) => removeWord(items, wordId));
      setSeenWords((words) => words.filter(({ id }) => id !== wordId));
    },
    stopListening: () => setQuestions(replaceListening),
  };
}
