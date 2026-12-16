import { useGrowth } from "@/components/study/StudyProvider";
import { getGrowth } from "@/lib/growth";
import { GrowthBar } from "./GrowthBar";
import styles from "./ExpResult.module.css";

export function ExpResult({ gainedExp }: { gainedExp: number }) {
  const growth = useGrowth();
  const previous = getGrowth(Math.max(growth.exp - gainedExp, 0));
  const hasGrown = previous.current.id !== growth.current.id;

  return (
    <section
      className={`${styles.result} ${hasGrown ? styles.grown : ""}`}
      role="status"
    >
      {hasGrown && (
        <p className={styles.message}>
          또미가 자랐어요!
          <br />
          이제 {growth.current.name}예요.
        </p>
      )}
      <p className={styles.gained}>+{gainedExp} EXP</p>
      <GrowthBar exp={growth.exp} growth={growth} />
    </section>
  );
}
