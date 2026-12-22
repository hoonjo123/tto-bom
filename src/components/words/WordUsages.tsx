import { Icon } from "@/components/ui/Icon";
import { speak } from "@/lib/speak";
import { splitExample, type Usage } from "@/lib/words";
import { PosTag } from "./PosTag";
import styles from "./WordUsages.module.css";

export function WordUsages({ usages }: { usages: Usage[] }) {
  if (usages.length === 0) {
    return null;
  }
  return (
    <section className={styles.usages}>
      <h3 className={styles.title}>이렇게도 써요</h3>
      <ul className={styles.list}>
        {usages.map((usage) => {
          const [before, target, after] = splitExample(usage);
          return (
            <li key={usage.example} className={styles.usage}>
              <div>
                <p className={styles.word}>
                  <b lang="en">{usage.word}</b>
                  <PosTag pos={usage.pos} />
                  {usage.meaning}
                </p>
                <p className={styles.example} lang="en">
                  {before}
                  <mark className={styles.target}>{target}</mark>
                  {after}
                </p>
                <p className={styles.translation}>{usage.exampleKo}</p>
              </div>
              <button
                className={styles.sound}
                onClick={() => speak(usage.example)}
                aria-label={`${usage.word} 예문 듣기`}
              >
                <Icon name="sound" size={20} />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
