import { useStudy } from "@/components/study/StudyProvider";
import { getStats } from "@/lib/progress";
import { words } from "@/lib/words";
import styles from "./TrailHeader.module.css";

type Props = {
  title: string;
  description: string;
};

export function TrailHeader({ title, description }: Props) {
  const { progress, reviews } = useStudy();
  const stats = getStats(progress, reviews);
  const total = words.length - stats.known;

  return (
    <header className={styles.header}>
      <div className={styles.summary}>
        <h1 className={styles.title}>{title}</h1>
        <span className={styles.description}>{description}</span>
      </div>
      <div className={styles.progressRow}>
        <progress
          className={styles.progress}
          value={stats.learned}
          max={total}
          aria-label="공부한 단어"
        />
        <span className={styles.count}>
          {stats.learned}{" "}
          <span className={styles.total}>/ {total.toLocaleString()}</span>
        </span>
      </div>
    </header>
  );
}
