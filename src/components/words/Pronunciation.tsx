import { getPronunciation } from "@/lib/words";
import styles from "./Pronunciation.module.css";

export function Pronunciation({ wordId }: { wordId: number }) {
  const pronunciation = getPronunciation(wordId);

  return pronunciation ? (
    <p className={styles.pronunciation}>[{pronunciation}]</p>
  ) : null;
}
