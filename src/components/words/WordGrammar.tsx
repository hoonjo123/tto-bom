import { getWordGrammar } from "@/lib/grammar";
import styles from "./WordGrammar.module.css";

const UNCOUNTABLE = "불가산";

export function WordGrammar({ wordId }: { wordId: number }) {
  const grammar = getWordGrammar(wordId);

  if (!grammar) {
    return null;
  }
  return (
    <div className={styles.grammar}>
      {grammar.tags.length > 0 && (
        <ul className={styles.tags}>
          {grammar.tags.map((tag) => (
            <li
              key={tag}
              className={`${styles.tag} ${tag === UNCOUNTABLE ? styles.uncountable : ""}`}
            >
              {tag}
            </li>
          ))}
        </ul>
      )}
      {grammar.forms.map(({ name, value }) => (
        <p key={name} className={styles.form}>
          <span className={styles.name}>{name}</span>
          <b lang="en">{value}</b>
        </p>
      ))}
    </div>
  );
}
