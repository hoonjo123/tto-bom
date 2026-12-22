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
  flying: "천천히 둘러보기",
};

type HoldProps = {
  icon: "jump" | "down";
  label: string;
  onHold: (isHeld: boolean) => void;
};

function HoldButton({ icon, label, onHold }: HoldProps) {
  const release = () => onHold(false);

  return (
    <button
      className={styles.jump}
      aria-label={label}
      onPointerDown={() => onHold(true)}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onContextMenu={(event) => event.preventDefault()}
    >
      <Icon name={icon} size={30} />
    </button>
  );
}

type Props = {
  park: Park;
  status: ParkStatus;
  onVisit: (spot: ParkSpot) => void;
};

export function ParkActions({ park, status, onVisit }: Props) {
  const { mode, near, isAuto, isRiding, isReturning } = status;
  const autoLabel = AUTO_LABELS[mode];
  const isWalking = mode === "walking";
  const isBoating = mode === "boating";
  const isBallooning = mode === "ballooning";
  const isFlying = mode === "flying";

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
      {isFlying && (
        <button
          className={styles.action}
          disabled={isReturning}
          onClick={park.touchDown}
        >
          {isReturning ? "내려앉는 중" : "내려앉기"}
        </button>
      )}
      {autoLabel && (
        <button
          className={styles.action}
          disabled={isFlying && isReturning}
          aria-pressed={isAuto}
          onClick={() => park.setAuto(!isAuto)}
        >
          {isAuto ? "멈추기" : autoLabel}
        </button>
      )}
      {isWalking && (
        <div className={styles.row}>
          <button
            className={styles.ride}
            aria-label="날개 펴고 날기"
            onClick={park.takeOff}
          >
            <Icon name="wings" size={28} />
          </button>
          <button
            className={styles.ride}
            aria-label={isRiding ? "자전거에서 내리기" : "자전거 타기"}
            aria-pressed={isRiding}
            onClick={() => park.setRiding(!isRiding)}
          >
            <Icon name="bike" size={28} />
          </button>
          <HoldButton icon="jump" label="점프" onHold={park.setJumping} />
        </div>
      )}
      {isFlying && (
        <div className={styles.row}>
          <HoldButton
            icon="down"
            label="아래로"
            onHold={(isHeld) => park.setLift(isHeld ? -1 : 0)}
          />
          <HoldButton
            icon="jump"
            label="위로"
            onHold={(isHeld) => park.setLift(isHeld ? 1 : 0)}
          />
        </div>
      )}
    </div>
  );
}
