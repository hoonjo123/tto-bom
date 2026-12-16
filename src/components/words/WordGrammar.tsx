import { getGrammarItems } from "@/lib/grammar";
import styles from "./WordGrammar.module.css";

export function WordGrammar({ wordId }: { wordId: number }) {
  const items = getGrammarItems(wordId);

  if (items.length === 0) {
    return null;
  }
  return (
    <dl className={styles.grammar}>
      {items.map(({ name, value, isEnglish }) => (
        <div key={name} className={styles.item}>
          <dt className={styles.name}>{name}</dt>
          <dd className={styles.value} lang={isEnglish ? "en" : undefined}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
