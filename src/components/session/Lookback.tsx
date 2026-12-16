import { useEffect } from "react";
import button from "@/components/ui/button.module.css";
import { WordCard } from "@/components/words/WordCard";
import { speak } from "@/lib/speak";
import type { Word } from "@/lib/words";
import { QuestionTitle } from "./QuestionTitle";
import question from "./question.module.css";
import styles from "./Lookback.module.css";

type Props = {
  words: Word[];
  index: number;
  onMove: (index: number) => void;
  onClose: () => void;
};

export function Lookback({ words, index, onMove, onClose }: Props) {
  const word = words[index];
  const isLast = index === words.length - 1;

  useEffect(() => speak(word.word), [word]);

  return (
    <>
      <div className={question.body}>
        <QuestionTitle>앞에서 본 단어예요</QuestionTitle>
        <WordCard key={word.id} word={word} className={question.enter} />
      </div>
      <footer className={question.footer}>
        <div className={question.footerInner}>
          <div className={styles.moves}>
            <button
              className={button.secondary}
              disabled={index === 0}
              onClick={() => onMove(index - 1)}
            >
              이전 단어
            </button>
            <span className={styles.count}>
              {index + 1} / {words.length}
            </span>
            <button
              className={button.secondary}
              disabled={isLast}
              onClick={() => onMove(index + 1)}
            >
              다음 단어
            </button>
          </div>
          <button className={button.primary} onClick={onClose}>
            풀던 곳으로 돌아가기
          </button>
        </div>
      </footer>
    </>
  );
}
