import type { ReactNode } from "react";
import { BattleScene, type Battle } from "@/components/battle/BattleScene";
import { Tomi } from "@/components/mascot/Tomi";
import { NoteButton } from "@/components/notes/NoteButton";
import button from "@/components/ui/button.module.css";
import { MONSTER_NAMES } from "@/lib/monster";
import type { Word } from "@/lib/words";
import { QuestionTitle } from "./QuestionTitle";
import { ResultBadge } from "./ResultBadge";
import question from "./question.module.css";
import styles from "./GradedQuestion.module.css";

type Props = {
  title: string;
  prompt: ReactNode;
  children: ReactNode;
  word: Word;
  battle?: Battle;
  streak: number;
  reason?: string | null;
  isReady: boolean;
  isChecked: boolean;
  isCorrect: boolean;
  onCheck: () => void;
  onNext: (isCorrect: boolean) => void;
};

const MIN_SHOWN_STREAK = 3;

function getResultTitle(isCorrect: boolean, battle: Battle | undefined) {
  if (battle) {
    const name = MONSTER_NAMES[battle.monster];
    if (isCorrect) {
      return `맞았어요! ${name}에게 명중!`;
    }
    return battle.tomiHp <= 1 ? "또미가 쓰러졌어요" : `앗, ${name}의 공격!`;
  }
  return isCorrect ? "맞았어요!" : "괜찮아요, 또 봐요";
}

export function GradedQuestion({
  title,
  prompt,
  children,
  word,
  battle,
  streak,
  reason,
  isReady,
  isChecked,
  isCorrect,
  onCheck,
  onNext,
}: Props) {
  const nextStreak = streak + 1;

  return (
    <>
      <div className={question.body}>
        {battle && (
          <BattleScene
            battle={battle}
            result={isChecked ? (isCorrect ? "hit" : "missed") : "none"}
          />
        )}
        <QuestionTitle>{title}</QuestionTitle>
        <div className={`${styles.prompt} ${question.enter}`}>
          {!battle && (
            <Tomi pose="read" width={104} className={styles.rabbit} />
          )}
          <div className={`${styles.bubble} ${battle ? styles.plain : ""}`}>
            {prompt}
          </div>
        </div>
        {children}
      </div>
      <footer
        className={`${question.footer} ${isChecked ? (isCorrect ? question.correct : question.wrong) : ""}`}
      >
        <div className={question.footerInner}>
          <div role="status">
            {isChecked && (
              <div
                className={`${styles.result} ${battle ? styles.compact : ""}`}
              >
                {!battle && (
                  <Tomi
                    pose={isCorrect ? "happy" : "comfort"}
                    width={84}
                    className={isCorrect ? styles.jumping : ""}
                  />
                )}
                <div className={styles.resultText}>
                  <strong className={styles.resultTitle}>
                    <ResultBadge isCorrect={isCorrect} />
                    {getResultTitle(isCorrect, battle)}
                  </strong>
                  {isCorrect && nextStreak >= MIN_SHOWN_STREAK && (
                    <span className={styles.streak}>
                      {nextStreak}번 연속 정답!
                    </span>
                  )}
                  <p>
                    <b lang="en">{word.word}</b> {word.meaning}
                  </p>
                  {reason && <p>{reason}</p>}
                  {!battle && <NoteButton wordId={word.id} />}
                </div>
                {battle && <NoteButton wordId={word.id} />}
              </div>
            )}
          </div>
          <button
            className={button.primary}
            disabled={!isReady}
            onClick={isChecked ? () => onNext(isCorrect) : onCheck}
          >
            {isChecked ? "다음" : "확인"}
          </button>
        </div>
      </footer>
    </>
  );
}
