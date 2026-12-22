import { useState } from "react";
import styles from "./ParkHint.module.css";

const STORAGE_KEY = "ttobom:park-hint-5";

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
        <div className={styles.mouse}>
          <dt>걷기</dt>
          <dd>방향키 또는 W A S D</dd>
        </div>
        <div>
          <dt>달리기</dt>
          <dd>앞으로 꾹 누르고 있기</dd>
        </div>
        <div className={styles.touch}>
          <dt>점프</dt>
          <dd>오른쪽 아래 화살표</dd>
        </div>
        <div className={styles.mouse}>
          <dt>점프</dt>
          <dd>스페이스바</dd>
        </div>
        <div className={styles.touch}>
          <dt>둘러보기</dt>
          <dd>화면 오른쪽을 밀기</dd>
        </div>
        <div className={styles.mouse}>
          <dt>둘러보기</dt>
          <dd>마우스로 끌기</dd>
        </div>
        <div>
          <dt>탈것</dt>
          <dd>자전거와 날개 버튼. 하늘에서는 위아래 화살표로 오르내려요</dd>
        </div>
        <div>
          <dt>단어</dt>
          <dd>물음표가 뜬 토끼를 도와주면 당근을 줘요</dd>
        </div>
        <div>
          <dt>놀거리</dt>
          <dd>기구, 오리배, 분수, 카페, 벤치에 가까이 가 보세요</dd>
        </div>
      </dl>
      <button className={styles.close} onClick={close}>
        알겠어요
      </button>
    </div>
  );
}
