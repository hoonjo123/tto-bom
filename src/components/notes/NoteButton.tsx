"use client";

import { useStudy, useStudyStore } from "@/components/study/StudyProvider";
import styles from "./NoteButton.module.css";

export function NoteButton({ wordId }: { wordId: number }) {
  const { notes } = useStudy();
  const { setNote } = useStudyStore();
  const isSaved = notes[wordId]?.isSaved ?? false;

  return (
    <button
      className={`${styles.button} ${isSaved ? styles.saved : ""}`}
      onClick={() => setNote(wordId, !isSaved)}
    >
      {isSaved ? "오답노트에서 빼기" : "오답노트에 추가"}
    </button>
  );
}
