import { useRouter } from "next/navigation";
import { Monster } from "@/components/battle/Monster";
import { Victory } from "@/components/battle/Victory";
import { ExpResult } from "@/components/growth/ExpResult";
import { NoteButton } from "@/components/notes/NoteButton";
import { Tomi } from "@/components/mascot/Tomi";
import button from "@/components/ui/button.module.css";
import type { MonsterKind } from "@/lib/monster";
import { requestWalk } from "@/lib/walk";
import { getShortMeaning, type Word } from "@/lib/words";
import { Finish } from "./Finish";
import { QuestionTitle } from "./QuestionTitle";
import question from "./question.module.css";
import styles from "./SessionResult.module.css";

type Props = {
  title: string;
  description: string;
  words: Word[];
  mistakes: ReadonlySet<number>;
  gainedExp?: number;
  beatenMonster?: MonsterKind;
};

export function SessionResult({
  title,
  description,
  words,
  mistakes,
  gainedExp = 0,
  beatenMonster,
}: Props) {
  const router = useRouter();

  const goToTrail = () => {
    if (gainedExp > 0) {
      requestWalk();
    }
    router.push("/", { scroll: false });
  };

  return (
    <main className={styles.page}>
      {beatenMonster ? <Victory /> : <Finish />}
      <div className={question.body}>
        <div className={styles.header}>
          <div className={`${styles.figures} ${styles.cheering}`}>
            <Tomi pose="happy" size={beatenMonster ? 170 : 210} />
            {beatenMonster && (
              <Monster kind={beatenMonster} mood="beaten" width={130} />
            )}
          </div>
          <QuestionTitle isLarge>{title}</QuestionTitle>
          <p>{description}</p>
        </div>
        {gainedExp > 0 && <ExpResult gainedExp={gainedExp} />}
        <ul className={styles.list}>
          {words.map((word) => (
            <li key={word.id} className={styles.item}>
              <div>
                <p className={styles.word} lang="en">
                  {word.word}
                </p>
                <p>{getShortMeaning(word)}</p>
                {mistakes.has(word.id) && (
                  <p className={styles.mistake}>헷갈렸던 단어</p>
                )}
              </div>
              <NoteButton wordId={word.id} />
            </li>
          ))}
        </ul>
      </div>
      <footer className={question.footer}>
        <div className={question.footerInner}>
          <button className={button.primary} onClick={goToTrail}>
            산책길로 가기
          </button>
        </div>
      </footer>
    </main>
  );
}
