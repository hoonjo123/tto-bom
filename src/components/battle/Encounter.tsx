import Link from "next/link";
import { QuestionTitle } from "@/components/session/QuestionTitle";
import button from "@/components/ui/button.module.css";
import { getTomiMaxHp, MONSTER_NAMES, type MonsterKind } from "@/lib/monster";
import { Monster } from "./Monster";
import styles from "./Encounter.module.css";

type Props = {
  monster: MonsterKind;
  wordCount: number;
  onStart: () => void;
};

export function Encounter({ monster, wordCount, onStart }: Props) {
  return (
    <main className={styles.page}>
      <div className={styles.monster}>
        <Monster kind={monster} mood="angry" width={250} />
      </div>
      <QuestionTitle isLarge>
        {MONSTER_NAMES[monster]}가 길을 막았어요!
      </QuestionTitle>
      <p className={styles.text}>
        단어 {wordCount}개를 모두 맞혀서 물리쳐 주세요.
        <br />
        {getTomiMaxHp(wordCount)}번 틀리면 또미가 쓰러지고,
        <br />
        처음부터 다시 싸워야 해요.
      </p>
      <div className={styles.actions}>
        <button className={button.primary} onClick={onStart}>
          맞서 싸우기
        </button>
        <Link className={button.secondary} href="/" scroll={false}>
          다음에 할게요
        </Link>
      </div>
    </main>
  );
}
