import { useState } from "react";
import styles from "./ParkHint.module.css";

const STORAGE_KEY = "ttobom:park-hint";

function readIsSeen(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "seen";
  } catch {
    return false;
  }
}

function saveIsSeen() {
  try {
    window.localStorage.setItem(STORAGE_KEY, "seen");
  } catch {
    return;
  }
}

export function ParkHint() {
  const [isSeen, setIsSeen] = useState(readIsSeen);

  if (isSeen) {
    return null;
  }

  const close = () => {
    saveIsSeen();
    setIsSeen(true);
  };

  return (
    <div className={styles.hint} role="dialog" aria-label="산책하는 방법">
      <dl className={styles.list}>
        <div className={styles.touch}>
          <dt>걷기</dt>
          <dd>화면 왼쪽을 누른 채 밀기</dd>
        </div>
        <div className={styles.touch}>
          <dt>둘러보기</dt>
          <dd>화면 오른쪽을 밀기</dd>
        </div>
        <div className={styles.mouse}>
          <dt>걷기</dt>
          <dd>방향키 또는 W A S D</dd>
        </div>
        <div className={styles.mouse}>
          <dt>둘러보기</dt>
          <dd>마우스로 끌기</dd>
        </div>
        <div>
          <dt>쉬기</dt>
          <dd>벤치 가까이 가서 앉기</dd>
        </div>
      </dl>
      <button className={styles.close} onClick={close}>
        알겠어요
      </button>
    </div>
  );
}
