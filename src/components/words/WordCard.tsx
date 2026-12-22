import { Icon } from "@/components/ui/Icon";
import { speak } from "@/lib/speak";
import { getUsages, splitExample, type Word } from "@/lib/words";
import { getWordStyle } from "./getWordStyle";
import { PosTag } from "./PosTag";
import { Pronunciation } from "./Pronunciation";
import { WordGrammar } from "./WordGrammar";
import { WordUsages } from "./WordUsages";
import styles from "./WordCard.module.css";

type Props = {
  word: Word;
  className?: string;
};

export function WordCard({ word, className = "" }: Props) {
  const [before, target, after] = splitExample(word);

  return (
    <article className={`${styles.card} ${className}`}>
      <div className={styles.wordRow}>
        <div>
          <h2 className={styles.word} style={getWordStyle(word)} lang="en">
            {word.word}
          </h2>
          <Pronunciation wordId={word.id} />
        </div>
        <button
          className={styles.sound}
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
        <div>
          <p className={styles.sentence} lang="en">
            {before}
            <mark className={styles.target}>{target}</mark>
            {after}
          </p>
          <p className={styles.translation}>{word.exampleKo}</p>
        </div>
        <button
          className={styles.smallSound}
          onClick={() => speak(word.example)}
          aria-label="예문 듣기"
        >
          <Icon name="sound" size={20} />
        </button>
      </div>
      <WordUsages usages={getUsages(word.id)} />
    </article>
  );
}
