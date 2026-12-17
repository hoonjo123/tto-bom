"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Page } from "@/components/layout/Page";
import { useStudy } from "@/components/study/StudyProvider";
import button from "@/components/ui/button.module.css";
import { EmptyWords } from "@/components/words/EmptyWords";
import { WordList } from "@/components/words/WordList";
import { NOTE_PRACTICE_SIZE } from "@/lib/plan";
import { getSavedNoteIds } from "@/lib/practice";
import { getWords } from "@/lib/words";
import styles from "./NotesScreen.module.css";

export function NotesScreen() {
  const { notes } = useStudy();
  const words = useMemo(() => getWords(getSavedNoteIds(notes)), [notes]);

  return (
    <Page>
      <h1 className={styles.title}>오답노트</h1>
      {words.length === 0 ? (
        <EmptyWords
          pose="happy"
          title="아직 담긴 단어가 없어요"
          description={
            "문제를 틀리면 저절로 담기고,\n어려운 단어는 직접 추가할 수도 있어요."
          }
        />
      ) : (
        <>
          <p className={styles.description}>
            어려운 단어 {words.length}개가 모여 있어요.
            {words.length > NOTE_PRACTICE_SIZE && (
              <>
                <br />싸울 때마다 {NOTE_PRACTICE_SIZE}개를 무작위로 뽑아요.
              </>
            )}
          </p>
          <Link className={button.primary} href="/practice?note=all">
            {words.length > NOTE_PRACTICE_SIZE
              ? `무작위 ${NOTE_PRACTICE_SIZE}개와 맞서 싸우기`
              : "맞서 싸우기"}
          </Link>
          <WordList words={words} />
        </>
      )}
    </Page>
  );
}
