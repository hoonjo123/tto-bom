"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { BattleSession } from "@/components/battle/BattleSession";
import { useDay, useStudy } from "@/components/study/StudyProvider";
import { findPracticeWordIds } from "@/lib/practice";
import { NOTE_PRACTICE_SIZE } from "@/lib/plan";
import { buildLesson, shuffle } from "@/lib/quiz";
import { canSpeak } from "@/lib/speak";
import { getWords, type Word } from "@/lib/words";
import { EmptySession } from "./EmptySession";
import { Session } from "./Session";
import { SessionResult } from "./SessionResult";
import { useSession } from "./useSession";

const EXIT_MESSAGE = "여기서 그만할까요?\n외운 기록은 그대로 남아 있어요.";

function LessonPractice({ words }: { words: Word[] }) {
  const session = useSession(() => buildLesson(words, canSpeak()));
  const [isFinished, setIsFinished] = useState(false);

  if (isFinished) {
    const correctCount = words.length - session.mistakes.size;
    return (
      <SessionResult
        title="한 번 더 끝!"
        description={`${words.length}개 중 ${correctCount}개를 한 번에 맞혔어요.`}
        words={words}
        mistakes={session.mistakes}
      />
    );
  }

  return (
    <Session
      session={session}
      exitMessage={EXIT_MESSAGE}
      onFinish={() => setIsFinished(true)}
    />
  );
}

export function PracticeScreen() {
  const params = useSearchParams();
  const { progress, reviews, notes, today } = useStudy();
  const day = useDay();
  const [words] = useState(() => {
    if (!day) {
      return [];
    }
    const ids = findPracticeWordIds(
      {
        lesson: params.get("lesson"),
        free: params.get("free"),
        date: params.get("date"),
        review: params.get("review"),
        note: params.get("note"),
      },
      { day, progress, reviews, notes, today },
    );
    return getWords(
      params.has("note") ? shuffle(ids).slice(0, NOTE_PRACTICE_SIZE) : ids,
    );
  });

  if (words.length === 0) {
    return <EmptySession message="다시 볼 단어가 없어요." />;
  }
  return params.has("lesson") || params.has("free") ? (
    <LessonPractice words={words} />
  ) : (
    <BattleSession words={words} exitMessage={EXIT_MESSAGE} />
  );
}
