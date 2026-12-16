import { useEffect } from "react";
import button from "@/components/ui/button.module.css";
import { Icon } from "@/components/ui/Icon";
import { PosTag } from "@/components/words/PosTag";
import { Pronunciation } from "@/components/words/Pronunciation";
import { WordGrammar } from "@/components/words/WordGrammar";
import { WordUsages } from "@/components/words/WordUsages";
import { speak } from "@/lib/speak";
import { getUsages, splitExample, type Word } from "@/lib/words";
import { QuestionTitle } from "./QuestionTitle";
import question from "./question.module.css";
import styles from "./IntroCard.module.css";

type Props = {
  word: Word;
  onNext: () => void;
  onKnown?: () => void;
};

export function IntroCard({ word, onNext, onKnown }: Props) {
  const [before, target, after] = splitExample(word);

  useEffect(() => speak(word.word), [word]);

  return (
    <>
      <div className={question.body}>
        <QuestionTitle>새로운 단어예요</QuestionTitle>
        <article className={`${styles.card} ${question.enter}`}>
          <div className={styles.wordRow}>
            <div>
              <h2 className={styles.word} lang="en">
                {word.word}
              </h2>
              <Pronunciation wordId={word.id} />
            </div>
            <button
              className={question.sound}
              onClick={() => speak(word.word)}
              aria-label="단어 듣기"
            >
              <Icon name="sound" />
            </button>
          </div>
          <p className={styles.meaning}>
            <PosTag pos={word.pos} />
            {word.meaning}
          </p>
          <WordGrammar wordId={word.id} />
          <div className={styles.example}>
            <p className={styles.sentence} lang="en">
              {before}
              <mark className={styles.target}>{target}</mark>
              {after}
            </p>
            <button
              className={question.sound}
              onClick={() => speak(word.example)}
              aria-label="예문 듣기"
            >
              <Icon name="sound" />
            </button>
          </div>
          <p className={styles.translation}>{word.exampleKo}</p>
          <WordUsages usages={getUsages(word.id)} />
        </article>
      </div>
      <footer className={question.footer}>
        <div className={question.footerInner}>
          {onKnown && (
            <button className={question.textButton} onClick={onKnown}>
              이미 아는 단어라 안 볼래요
            </button>
          )}
          <button className={button.primary} onClick={onNext}>
            다음
          </button>
        </div>
      </footer>
    </>
  );
}
