import styles from "./PosTag.module.css";

const COLORS: Record<string, string> = {
  명사: styles.noun,
  동사: styles.verb,
  형용사: styles.adjective,
  부사: styles.adverb,
};

export function PosTag({ pos }: { pos: string }) {
  return <span className={`${styles.tag} ${COLORS[pos] ?? ""}`}>{pos}</span>;
}
