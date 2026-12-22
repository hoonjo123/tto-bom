import type { RabbitPose } from "@/components/mascot/Rabbit";
import { Tomi } from "@/components/mascot/Tomi";
import { useGrowth } from "@/components/study/StudyProvider";
import { MONSTER_NAMES, type MonsterKind } from "@/lib/monster";
import { Monster } from "./Monster";
import styles from "./BattleScene.module.css";

export type Battle = {
  monster: MonsterKind;
  monsterHp: number;
  monsterMaxHp: number;
  tomiHp: number;
  tomiMaxHp: number;
};

type BattleResult = "none" | "hit" | "missed";

type Props = {
  battle: Battle;
  result: BattleResult;
};

type HpProps = {
  name: string;
  hp: number;
  maxHp: number;
  className: string;
};

function Hp({ name, hp, maxHp, className }: HpProps) {
  return (
    <div className={`${styles.hp} ${className}`}>
      <p className={styles.hpText}>
        <strong>{name}</strong>
        <span>
          {hp} / {maxHp}
        </span>
      </p>
      <div className={styles.track}>
        <div
          className={styles.bar}
          style={{ width: `${(hp / maxHp) * 100}%` }}
        />
      </div>
    </div>
  );
}

function getTomiPose(result: BattleResult, hp: number): RabbitPose {
  if (hp === 0) {
    return "faint";
  }
  const poses: Record<BattleResult, RabbitPose> = {
    none: "walk",
    hit: "happy",
    missed: "comfort",
  };
  return poses[result];
}

export function BattleScene({ battle, result }: Props) {
  const { current } = useGrowth();
  const isHit = result === "hit";
  const isMissed = result === "missed";
  const tomiHp = battle.tomiHp - (isMissed ? 1 : 0);
  const monsterMotion = isHit
    ? styles.damaged
    : isMissed
      ? styles.attackLeft
      : "";
  const tomiMotion = isMissed
    ? styles.damaged
    : isHit
      ? styles.attackRight
      : "";

  return (
    <section className={styles.scene} aria-label="대결">
      <Hp
        className={styles.monsterHp}
        name={MONSTER_NAMES[battle.monster]}
        hp={battle.monsterHp - (isHit ? 1 : 0)}
        maxHp={battle.monsterMaxHp}
      />
      <div className={`${styles.monster} ${monsterMotion}`}>
        <Monster
          kind={battle.monster}
          mood={isHit ? "hurt" : "angry"}
          width={122}
        />
      </div>
      <div className={`${styles.tomi} ${tomiMotion}`}>
        <Tomi pose={getTomiPose(result, tomiHp)} size={138} />
      </div>
      <Hp
        className={styles.tomiHp}
        name={current.name}
        hp={tomiHp}
        maxHp={battle.tomiMaxHp}
      />
    </section>
  );
}
