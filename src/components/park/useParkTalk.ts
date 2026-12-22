import { useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useStudy, useStudyStore } from "@/components/study/StudyProvider";
import { addCarrot, readBasket, saveBasket } from "@/lib/carrots";
import { findParkWords, pickParkWordId } from "@/lib/parkWords";
import { buildChat, type Choice } from "@/lib/quiz";
import { getWords } from "@/lib/words";

export type TodayCount = {
  recalled: number;
  total: number;
};

export function useParkTalk() {
  const { account } = useAuth();
  const { progress, reviews, today } = useStudy();
  const { setNote } = useStudyStore();
  const userId = account?.id ?? "";
  const [basket, setBasket] = useState(() => readBasket(userId));
  const [missedIds, setMissedIds] = useState<number[]>([]);
  const [question, setQuestion] = useState<Choice | null>(null);
  const parkWords = useMemo(
    () => findParkWords({ progress, reviews, today }),
    [progress, reviews, today],
  );

  const recalledIds = basket.date === today ? basket.wordIds : [];
  const { todayIds, olderIds } = parkWords;
  const countLeft = (ids: number[]) =>
    ids.filter((id) => !recalledIds.includes(id)).length;

  const ask = () => {
    const id = pickParkWordId(parkWords, recalledIds, missedIds);
    const [word] = id === null ? [] : getWords([id]);
    setQuestion(word ? buildChat(word) : null);
  };

  const answer = (isCorrect: boolean) => {
    if (!question) {
      return;
    }
    const { id } = question.word;
    const others = missedIds.filter((missedId) => missedId !== id);
    setMissedIds(isCorrect ? others : [...others, id]);
    if (isCorrect) {
      const next = addCarrot(basket, id, today);
      setBasket(next);
      saveBasket(userId, next);
    } else {
      setNote(id, true);
    }
  };

  const todayCount: TodayCount | null =
    question && todayIds.includes(question.word.id)
      ? {
          recalled: todayIds.length - countLeft(todayIds),
          total: todayIds.length,
        }
      : null;

  return {
    question,
    carrotCount: basket.total,
    wordCount: countLeft(todayIds) + countLeft(olderIds),
    todayCount,
    ask,
    answer,
  };
}
