import { useState } from "react";
import { removeWord, replaceListening, retry, type Question } from "@/lib/quiz";

export function useSession(createQuestions: () => Question[]) {
  const [questions, setQuestions] = useState(createQuestions);
  const [solvedCount, setSolvedCount] = useState(0);
  const [missCount, setMissCount] = useState(0);
  const [mistakes, setMistakes] = useState<ReadonlySet<number>>(new Set());

  const current = questions[0];

  const solve = () => {
    setQuestions((items) => items.slice(1));
    setSolvedCount((count) => count + 1);
  };

  const fail = () => {
    if (current.kind === "choice") {
      setMistakes((ids) => new Set(ids).add(current.word.id));
    }
    setMissCount((count) => count + 1);
    setQuestions(([first, ...rest]) => [...rest, retry(first)]);
  };

  return {
    current: current as Question | undefined,
    solvedCount,
    totalCount: solvedCount + questions.length,
    missCount,
    mistakes,
    solve,
    fail,
    skipWord: (wordId: number) =>
      setQuestions((items) => removeWord(items, wordId)),
    stopListening: () => setQuestions(replaceListening),
  };
}
