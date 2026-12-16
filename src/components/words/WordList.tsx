import { useStudy, useStudyStore } from "@/components/study/StudyProvider";
import type { Word } from "@/lib/words";
import { WordItem } from "./WordItem";
import styles from "./WordList.module.css";

export function WordList({ words }: { words: Word[] }) {
  const { progress } = useStudy();
  const { markKnown } = useStudyStore();

  return (
    <ul className={styles.list}>
      {words.map((word) => (
        <WordItem
          key={word.id}
          word={word}
          progress={progress[word.id]}
          onChangeKnown={markKnown}
        />
      ))}
    </ul>
  );
}
