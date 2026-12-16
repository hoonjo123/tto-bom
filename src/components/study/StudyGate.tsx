"use client";

import type { ReactNode } from "react";
import { Rabbit } from "@/components/mascot/Rabbit";
import button from "@/components/ui/button.module.css";
import { useStudy, useStudyStore } from "./StudyProvider";
import styles from "./StudyGate.module.css";

export function StudyGate({ children }: { children: ReactNode }) {
  const { isReady, hasError } = useStudy();
  const { sync } = useStudyStore();

  if (isReady) {
    return children;
  }
  return (
    <main className={styles.center} role="status">
      <Rabbit pose={hasError ? "comfort" : "walk"} width={132} />
      {hasError ? (
        <>
          <p>외운 기록을 불러오지 못했어요.</p>
          <button className={button.secondary} onClick={sync}>
            다시 불러오기
          </button>
        </>
      ) : (
        <p>외운 기록을 불러오는 중</p>
      )}
    </main>
  );
}
