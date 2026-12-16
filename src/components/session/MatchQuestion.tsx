import { useState } from "react";
import button from "@/components/ui/button.module.css";
import {
  playCorrectSound,
  playMatchSound,
  playWrongSound,
} from "@/lib/effects";
import { shuffle } from "@/lib/quiz";
import { speak } from "@/lib/speak";
import { getShortMeaning, type Word } from "@/lib/words";
import { QuestionTitle } from "./QuestionTitle";
import question from "./question.module.css";
import styles from "./MatchQuestion.module.css";

type Side = "word" | "meaning";

type Pick = {
  side: Side;
  id: number;
};

type Props = {
  words: Word[];
  onNext: () => void;
};

export function MatchQuestion({ words, onNext }: Props) {
  const [columns] = useState(() => ({
    word: shuffle(words),
    meaning: shuffle(words),
  }));
  const [picked, setPicked] = useState<Pick | null>(null);
  const [wrongPair, setWrongPair] = useState<Pick[]>([]);
  const [matched, setMatched] = useState<ReadonlySet<number>>(new Set());
  const isDone = matched.size === words.length;

  const pick = (side: Side, word: Word) => {
    if (side === "word") {
      speak(word.word);
    }
    const next = { side, id: word.id };
    setWrongPair([]);
    if (!picked || picked.side === side) {
      setPicked(next);
      return;
    }
    if (picked.id === word.id) {
      setMatched((ids) => new Set(ids).add(word.id));
      if (matched.size + 1 === words.length) {
        playCorrectSound(1);
      } else {
        playMatchSound();
      }
    } else {
      playWrongSound();
      setWrongPair([picked, next]);
    }
    setPicked(null);
  };

  const renderTile = (side: Side, word: Word) => {
    const isSame = (item: Pick) => item.side === side && item.id === word.id;
    return (
      <li key={word.id}>
        <button
          className={`${styles.tile} ${wrongPair.some(isSame) ? styles.wrong : ""}`}
          lang={side === "word" ? "en" : undefined}
          aria-pressed={picked !== null && isSame(picked)}
          disabled={matched.has(word.id)}
          onClick={() => pick(side, word)}
        >
          {side === "word" ? word.word : getShortMeaning(word)}
        </button>
      </li>
    );
  };

  return (
    <>
      <div className={question.body}>
        <QuestionTitle>짝을 맞춰 보세요</QuestionTitle>
        <div className={`${styles.columns} ${question.enter}`}>
          <ul className={styles.column}>
            {columns.word.map((word) => renderTile("word", word))}
          </ul>
          <ul className={styles.column}>
            {columns.meaning.map((word) => renderTile("meaning", word))}
          </ul>
        </div>
        <p className={styles.status} role="status">
          {wrongPair.length > 0 && "짝이 아니에요. 다시 골라 보세요."}
          {isDone && "모두 맞췄어요!"}
        </p>
      </div>
      <footer className={question.footer}>
        <div className={question.footerInner}>
          <button
            className={button.primary}
            disabled={!isDone}
            onClick={onNext}
          >
            다음
          </button>
        </div>
      </footer>
    </>
  );
}
