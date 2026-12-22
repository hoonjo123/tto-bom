import { useState } from "react";
import type { Battle } from "@/components/battle/BattleScene";
import { getSpelling, type Question } from "@/lib/quiz";
import { GradedQuestion } from "./GradedQuestion";
import { useCheck } from "./useCheck";
import question from "./question.module.css";
import styles from "./SpellQuestion.module.css";

type Props = {
  question: Extract<Question, { kind: "spell" }>;
  battle?: Battle;
  streak: number;
  onNext: (isCorrect: boolean) => void;
  onWrong: () => void;
};

export function SpellQuestion({
  question: { word, tiles },
  battle,
  streak,
  onNext,
  onWrong,
}: Props) {
  const [picked, setPicked] = useState<number[]>([]);
  const isCorrect =
    picked.map((index) => tiles[index]).join("") === getSpelling(word);
  const { isChecked, check } = useCheck({
    isCorrect,
    streak,
    speech: word.word,
    onWrong,
  });

  const getAnswerClass = () => {
    if (!isChecked) {
      return "";
    }
    return isCorrect ? styles.correct : styles.wrong;
  };

  return (
    <GradedQuestion
      title="철자를 맞춰 보세요"
      prompt={<p className={question.korean}>{word.meaning}</p>}
      word={word}
      battle={battle}
      streak={streak}
      isReady={picked.length === tiles.length}
      isChecked={isChecked}
      isCorrect={isCorrect}
      onCheck={check}
      onNext={onNext}
    >
      <fieldset
        className={`${styles.board} ${question.enter}`}
        disabled={isChecked}
        lang="en"
      >
        <legend className={question.legend}>글자</legend>
        <div className={`${styles.answer} ${getAnswerClass()}`}>
          {picked.map((index) => (
            <button
              key={index}
              className={styles.letter}
              aria-label={`${tiles[index]} 빼기`}
              onClick={() =>
                setPicked((items) => items.filter((item) => item !== index))
              }
            >
              {tiles[index]}
            </button>
          ))}
        </div>
        <div className={styles.tiles}>
          {tiles.map((tile, index) => (
            <button
              key={index}
              className={styles.tile}
              disabled={picked.includes(index)}
              onClick={() => setPicked((items) => [...items, index])}
            >
              {tile}
            </button>
          ))}
        </div>
      </fieldset>
    </GradedQuestion>
  );
}
