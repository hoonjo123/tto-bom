"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useDay, useStudy, useStudyStore } from "@/components/study/StudyProvider";
import { buildFreeLessons } from "@/lib/freeLesson";
import { EXP_PER_WORD } from "@/lib/growth";
import { buildLesson } from "@/lib/quiz";
import { canSpeak } from "@/lib/speak";
import { words as allWords, type Word } from "@/lib/words";
import { EmptySession } from "./EmptySession";
import { Session } from "./Session";
import { SessionResult } from "./SessionResult";
import { useSession } from "./useSession";

function Lesson({ words }: { words: Word[] }) {
  const { completeLesson, markKnown } = useStudyStore();
  const [lessonWords, setLessonWords] = useState(words);
  const [isSaved, setIsSaved] = useState(false);
  const session = useSession(() => buildLesson(words, canSpeak()));

  const finish = () => {
    completeLesson(lessonWords.map((word) => word.id));
    setIsSaved(true);
  };

  const skipKnownWord = (word: Word) => {
    markKnown(word.id, true);
    setLessonWords((items) => items.filter((item) => item.id !== word.id));
    session.skipWord(word.id);
  };

  if (isSaved || lessonWords.length === 0) {
    return (
      <SessionResult
        title="레슨 끝!"
        description={
          lessonWords.length > 0
            ? `새 단어 ${lessonWords.length}개를 외웠어요.`
            : "모두 아는 단어라 건너뛰었어요."
        }
        words={lessonWords}
        mistakes={session.mistakes}
        gainedExp={lessonWords.length * EXP_PER_WORD}
      />
    );
  }

  return (
    <Session
      session={session}
      exitMessage={"지금 그만하면\n이 레슨은 처음부터 다시 해야 해요."}
      onFinish={finish}
      onKnown={skipKnownWord}
    />
  );
}

export function LessonScreen() {
  const params = useSearchParams();
  const { plan, progress } = useStudy();
  const day = useDay();
  const [words] = useState(() => {
    if (plan?.mode !== "free") {
      return day?.nextLessonWords ?? [];
    }
    const number = Number(params.get("number"));
    const lesson = buildFreeLessons(allWords, progress).find(
      (item) => item.number === number,
    );
    return lesson?.unseenWords ?? [];
  });

  return words.length > 0 ? (
    <Lesson words={words} />
  ) : (
    <EmptySession message="지금은 새로 외울 단어가 없어요." />
  );
}
