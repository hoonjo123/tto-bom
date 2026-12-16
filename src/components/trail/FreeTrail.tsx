"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Ambush } from "@/components/battle/Ambush";
import { SaveNotice } from "@/components/study/SaveNotice";
import { useStudy } from "@/components/study/StudyProvider";
import button from "@/components/ui/button.module.css";
import { buildFreeLessons } from "@/lib/freeLesson";
import { getReviewMonster, MONSTER_NAMES } from "@/lib/monster";
import { buildFreeTrail } from "@/lib/trail";
import { words } from "@/lib/words";
import { Trail } from "./Trail";
import { TrailHeader } from "./TrailHeader";
import styles from "./TrailScreen.module.css";

type Props = {
  dueCount: number;
  reviewedCount: number;
};

export function FreeTrail({ dueCount, reviewedCount }: Props) {
  const { progress, today } = useStudy();
  const monster = getReviewMonster(today, reviewedCount);
  const trail = useMemo(
    () => buildFreeTrail(buildFreeLessons(words, progress)),
    [progress],
  );

  return (
    <main className={styles.page}>
      <TrailHeader title="자유로운 산책" description="일반 모드" />
      <div className={styles.notices}>
        <SaveNotice />
        {dueCount > 0 && (
          <section className={`${styles.notice} ${styles.review}`}>
            <Ambush kind={monster} width={64} isPeeking />
            <p>
              {MONSTER_NAMES[monster]}가 숨어 있어요.
              <br />
              복습할 단어 {dueCount}개
            </p>
            <Link className={button.secondary} href="/review">
              싸우기
            </Link>
          </section>
        )}
      </div>
      <Trail {...trail} finishedMessage="모든 레슨 끝!" canStudyMore={false} />
    </main>
  );
}
