import { memo } from "react";
import { NoteButton } from "@/components/notes/NoteButton";
import button from "@/components/ui/button.module.css";
import { formatDate } from "@/lib/date";
import { isLearned, isMastered, type Progress } from "@/lib/progress";
import { speak } from "@/lib/speak";
import { getUsages, type Word } from "@/lib/words";
import { WordGrammar } from "./WordGrammar";
import { WordUsages } from "./WordUsages";
import styles from "./WordItem.module.css";

type Props = {
  word: Word;
  progress: Progress | undefined;
  onChangeKnown: (wordId: number, known: boolean) => void;
};

function getStatus(progress: Progress | undefined): string {
  if (progress?.known) {
    return "아는 단어";
  }
  if (isMastered(progress)) {
    return "완전히 외움";
  }
  return isLearned(progress)
    ? `${formatDate(progress.nextReview)} 복습`
    : "아직 안 봄";
}

export const WordItem = memo(function WordItem({
  word,
  progress,
  onChangeKnown,
}: Props) {
  const isKnown = progress?.known ?? false;

  return (
    <li className={styles.row}>
      <details>
        <summary className={styles.summary}>
          <span className={styles.word} lang="en">
            {word.word}
          </span>
          <span className={styles.status}>{getStatus(progress)}</span>
          <span className={styles.meaning}>{word.meaning}</span>
        </summary>
        <div className={styles.detail}>
          <p lang="en">{word.example}</p>
          <p className={styles.translation}>{word.exampleKo}</p>
          <WordGrammar wordId={word.id} />
          <WordUsages usages={getUsages(word.id)} />
          <div className={styles.actions}>
            <NoteButton wordId={word.id} />
            <button
              className={button.secondary}
              onClick={() => speak(`${word.word}. ${word.example}`)}
            >
              듣기
            </button>
            <button
              className={button.secondary}
              onClick={() => onChangeKnown(word.id, !isKnown)}
            >
              {isKnown ? "다시 외우기" : "아는 단어로 빼기"}
            </button>
          </div>
        </div>
      </details>
    </li>
  );
});
