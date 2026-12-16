"use client";

import { Credit } from "@/components/layout/Credit";
import { Rabbit } from "@/components/mascot/Rabbit";
import button from "@/components/ui/button.module.css";
import { useAuth } from "./AuthProvider";
import styles from "./LoginScreen.module.css";

export function LoginScreen() {
  const { error, login } = useAuth();

  return (
    <main className={styles.page}>
      <div className={styles.intro}>
        <Rabbit pose="hello" width={190} />
        <h1 className={styles.title}>또봄</h1>
        <p className={styles.description}>
          하루에 조금씩 산책하듯,
          <br />
          토익 단어를 문제로 풀며 외워요.
        </p>
      </div>
      <div className={styles.actions}>
        <p className={styles.error} role="alert">
          {error}
        </p>
        <button className={button.primary} onClick={login}>
          Google로 로그인
        </button>
        <Credit />
      </div>
    </main>
  );
}
