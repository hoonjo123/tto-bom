"use client";

import { useStudy } from "./StudyProvider";
import styles from "./SaveNotice.module.css";

export function SaveNotice() {
  const { hasError } = useStudy();

  return hasError ? (
    <p className={styles.notice} role="status">
      아직 서버에 저장하지 못했어요.
      <br />이 기기에 보관했다가 연결되면 저장해요.
    </p>
  ) : null;
}
