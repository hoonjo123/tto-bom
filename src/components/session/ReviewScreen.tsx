"use client";

import { useState } from "react";
import { BattleSession } from "@/components/battle/BattleSession";
import { useDay, useStudy, useStudyStore } from "@/components/study/StudyProvider";
import { EXP_PER_REVIEW } from "@/lib/growth";
import { getReviewMonster } from "@/lib/monster";
import { REVIEW_SIZE } from "@/lib/plan";
import { EmptySession } from "./EmptySession";

const EXIT_MESSAGE =
  "지금 도망가면\n이 복습은 처음부터 다시 해야 해요.";

export function ReviewScreen() {
  const day = useDay();
  const { today } = useStudy();
  const { completeReviews } = useStudyStore();
  const [words] = useState(() => day?.dueWords.slice(0, REVIEW_SIZE) ?? []);

  return words.length > 0 ? (
    <BattleSession
      words={words}
      exitMessage={EXIT_MESSAGE}
      monster={getReviewMonster(today, day?.reviewedToday ?? 0)}
      gainedExp={words.length * EXP_PER_REVIEW}
      onWin={(mistakes) =>
        completeReviews(
          words.map((word) => word.id),
          mistakes,
        )
      }
    />
  ) : (
    <EmptySession message="지금은 복습할 단어가 없어요." />
  );
}
