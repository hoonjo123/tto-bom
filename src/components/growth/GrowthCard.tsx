import { Rabbit } from "@/components/mascot/Rabbit";
import { Tomi } from "@/components/mascot/Tomi";
import { useGrowth } from "@/components/study/StudyProvider";
import { GROWTH_STAGES } from "@/lib/growth";
import { GrowthBar } from "./GrowthBar";
import styles from "./GrowthCard.module.css";

export function GrowthCard() {
  const growth = useGrowth();

  return (
    <section className={styles.card} aria-label="또미 키우기">
      <div className={styles.current}>
        <Tomi pose="hello" width={124} />
        <div className={styles.info}>
          <h2 className={styles.name}>{growth.current.name}</h2>
          <p className={styles.exp}>{growth.exp} EXP</p>
          <GrowthBar exp={growth.exp} growth={growth} />
        </div>
      </div>
      <ol className={styles.stages}>
        {GROWTH_STAGES.map(({ id, name, exp }) => {
          const isOpen = growth.exp >= exp;
          return (
            <li key={id} className={isOpen ? "" : styles.locked}>
              <Rabbit pose="happy" width={50} stage={id} />
              <span>{isOpen ? name.split(" ")[0] : "?"}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
