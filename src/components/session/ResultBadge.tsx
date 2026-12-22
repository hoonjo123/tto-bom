import type { CSSProperties } from "react";
import { Icon } from "@/components/ui/Icon";
import styles from "./ResultBadge.module.css";

const SPARK_COLORS = ["#ffcf56", "#ff9d94", "#6ccbf2", "#b9a8f5"];
const SPARKS = Array.from({ length: 12 }, (_, index) => index);

export function ResultBadge({ isCorrect }: { isCorrect: boolean }) {
  return (
    <span
      className={`${styles.badge} ${isCorrect ? styles.correct : styles.wrong}`}
      aria-hidden="true"
    >
      {isCorrect &&
        SPARKS.map((index) => (
          <span
            key={index}
            className={styles.spark}
            style={
              {
                "--angle": `${(360 / SPARKS.length) * index}deg`,
                "--distance": index % 2 === 0 ? "38px" : "27px",
                background: SPARK_COLORS[index % SPARK_COLORS.length],
              } as CSSProperties
            }
          />
        ))}
      <Icon name={isCorrect ? "check" : "close"} size={16} />
    </span>
  );
}
