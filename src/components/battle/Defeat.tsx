import Link from "next/link";
import { Tomi } from "@/components/mascot/Tomi";
import { QuestionTitle } from "@/components/session/QuestionTitle";
import question from "@/components/session/question.module.css";
import button from "@/components/ui/button.module.css";
import { MONSTER_NAMES, type MonsterKind } from "@/lib/monster";
import type { Word } from "@/lib/words";
import { Monster } from "./Monster";
import styles from "./Defeat.module.css";

type Props = {
  monster: MonsterKind;
  words: Word[];
  onRetry: () => void;
};

export function Defeat({ monster, words, onRetry }: Props) {
  return (
    <main className={styles.page}>
      <div className={question.body}>
        <div className={styles.header}>
          <div className={styles.figures}>
            <Tomi pose="faint" size={160} />
            <Monster kind={monster} mood="angry" width={150} />
          </div>
          <QuestionTitle isLarge>
            {MONSTER_NAMES[monster]}에게 졌어요
          </QuestionTitle>
          <p>
            이번 대결은 저장되지 않았어요.
            <br />
            틀린 단어를 외우고 다시 도전하세요.
          </p>
        </div>
        <ul className={styles.list}>
          {words.map((word) => (
            <li key={word.id} className={styles.item}>
              <p className={styles.word}>
                <b lang="en">{word.word}</b> {word.meaning}
              </p>
              <p lang="en">{word.example}</p>
              <p className={styles.translation}>{word.exampleKo}</p>
            </li>
          ))}
        </ul>
      </div>
      <footer className={question.footer}>
        <div className={question.footerInner}>
          <button className={button.primary} onClick={onRetry}>
            다시 도전하기
          </button>
          <Link className={button.secondary} href="/" scroll={false}>
            산책길로 가기
          </Link>
        </div>
      </footer>
    </main>
  );
}
