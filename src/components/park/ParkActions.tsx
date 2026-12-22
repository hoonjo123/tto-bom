import { Icon } from "@/components/ui/Icon";
import type {
  Park,
  ParkMode,
  ParkSpot,
  ParkStatus,
} from "@/lib/park/createPark";
import styles from "./ParkActions.module.css";

const SPOT_LABELS: Record<ParkSpot, string> = {
  talk: "말 걸기",
  boat: "오리배 타기",
  balloon: "기구 타기",
  fountain: "소원 빌기",
  cafe: "커피 마시기",
  bench: "앉아서 쉬기",
};

const AUTO_LABELS: Partial<Record<ParkMode, string>> = {
  walking: "자동 산책",
  boating: "둥둥 떠다니기",
  ballooning: "천천히 둘러보기",
};

type Props = {
  park: Park;
  status: ParkStatus;
  onVisit: (spot: ParkSpot) => void;
};

export function ParkActions({ park, status, onVisit }: Props) {
  const { mode, near, isAuto, isReturning } = status;
  const autoLabel = AUTO_LABELS[mode];
  const isWalking = mode === "walking";
  const isBoating = mode === "boating";
  const isBallooning = mode === "ballooning";

  return (
    <div className={styles.actions}>
      {near && (
        <button className={styles.visit} onClick={() => onVisit(near)}>
          {SPOT_LABELS[near]}
        </button>
      )}
      {(mode === "sitting" || mode === "coffee") && (
        <button className={styles.action} onClick={park.standUp}>
          일어나기
        </button>
      )}
      {isBoating && (
        <button
          className={styles.action}
          disabled={isReturning}
          onClick={park.returnBoat}
        >
          {isReturning ? "선착장으로 가는 중" : "선착장으로 가기"}
        </button>
      )}
      {isBallooning && (
        <button
          className={styles.action}
          disabled={isReturning}
          onClick={park.returnBalloon}
        >
          {isReturning ? "내려가는 중" : "내려가기"}
        </button>
      )}
      {autoLabel && (
        <button
          className={styles.action}
          aria-pressed={isAuto}
          onClick={() => park.setAuto(!isAuto)}
        >
          {isAuto ? "멈추기" : autoLabel}
        </button>
      )}
      {isWalking && (
        <button
          className={styles.jump}
          aria-label="점프"
          onPointerDown={() => park.setJumping(true)}
          onPointerUp={() => park.setJumping(false)}
          onPointerLeave={() => park.setJumping(false)}
          onPointerCancel={() => park.setJumping(false)}
          onContextMenu={(event) => event.preventDefault()}
        >
          <Icon name="jump" size={30} />
        </button>
      )}
    </div>
  );
}
