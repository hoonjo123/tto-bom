import { useState, type FormEvent } from "react";
import styles from "./ParkPanel.module.css";

const WISH_LENGTH = 40;

export function WishPanel({ onWish }: { onWish: (wish: string) => void }) {
  const [wish, setWish] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onWish(wish.trim());
  };

  return (
    <form className={styles.panel} onSubmit={submit}>
      <h2 className={styles.title}>어떤 소원을 빌까요?</h2>
      <input
        className={styles.input}
        value={wish}
        onChange={(event) => setWish(event.target.value)}
        maxLength={WISH_LENGTH}
        placeholder="토익 900점 넘게 해 주세요"
        aria-label="소원"
        autoComplete="off"
      />
      <p className={styles.note}>
        소원은 저장하지 않아요. 비워 두고 마음속으로 빌어도 돼요.
      </p>
      <button className={styles.submit}>동전 던지기</button>
    </form>
  );
}
