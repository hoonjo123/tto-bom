import type { getGrowth } from "@/lib/growth";
import styles from "./GrowthBar.module.css";

type Props = {
  exp: number;
  growth: ReturnType<typeof getGrowth>;
};

export function GrowthBar({ exp, growth: { next, percent } }: Props) {
  return (
    <div className={styles.growth}>
      <progress
        className={styles.bar}
        value={percent}
        max={100}
        aria-label="다음 모습까지"
      />
      <p className={styles.text}>
        {next
          ? `${next.name}까지 ${next.exp - exp} EXP`
          : "또미가 다 자랐어요!"}
      </p>
    </div>
  );
}
