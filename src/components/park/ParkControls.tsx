import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type WheelEvent,
} from "react";
import type { Park } from "@/lib/park/createPark";
import styles from "./ParkControls.module.css";

const STICK_REACH = 46;
const PINCH_RATIO = 1.3;
const WHEEL_STEP = 90;

const KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, 1],
  KeyW: [0, 1],
  ArrowDown: [0, -1],
  KeyS: [0, -1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};

type Stick = {
  x: number;
  y: number;
  dx: number;
  dy: number;
};

type Drag = {
  isStick: boolean;
  x: number;
  y: number;
};

type Props = {
  park: Park;
  isRunning: boolean;
  isPaused: boolean;
  onZoom: (step: number) => void;
};

export function ParkControls({ park, isRunning, isPaused, onZoom }: Props) {
  const drags = useRef(new Map<number, Drag>());
  const pinch = useRef<number | null>(null);
  const wheel = useRef(0);
  const [stick, setStick] = useState<Stick | null>(null);

  useEffect(() => {
    if (isPaused) {
      return;
    }
    const pressed = new Set<string>();

    const move = () => {
      const sum = [...pressed].reduce(
        ([x, y], code) => [x + KEYS[code][0], y + KEYS[code][1]],
        [0, 0],
      );
      const length = Math.hypot(sum[0], sum[1]) || 1;
      park.setStick(sum[0] / length, sum[1] / length);
    };
    const press = (event: KeyboardEvent) => {
      if (event.code === "Space") {
        event.preventDefault();
        park.setJumping(true);
        return;
      }
      if (event.code.startsWith("Shift")) {
        park.setLift(-1);
        return;
      }
      if (event.code in KEYS && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        pressed.add(event.code);
        move();
      }
    };
    const release = (event: KeyboardEvent) => {
      if (event.code === "Space") {
        park.setJumping(false);
        return;
      }
      if (event.code.startsWith("Shift")) {
        park.setLift(0);
        return;
      }
      if (pressed.delete(event.code)) {
        move();
      }
    };
    const releaseAll = () => {
      pressed.clear();
      move();
      park.setJumping(false);
    };

    window.addEventListener("keydown", press);
    window.addEventListener("keyup", release);
    window.addEventListener("blur", releaseAll);
    return () => {
      releaseAll();
      window.removeEventListener("keydown", press);
      window.removeEventListener("keyup", release);
      window.removeEventListener("blur", releaseAll);
    };
  }, [park, isPaused]);

  const handleDown = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    const hasStick = [...drags.current.values()].some(({ isStick }) => isStick);
    const isStick =
      event.pointerType !== "mouse" && x < box.width / 2 && !hasStick;

    event.currentTarget.setPointerCapture(event.pointerId);
    drags.current.set(event.pointerId, {
      isStick,
      x: event.clientX,
      y: event.clientY,
    });
    if (isStick) {
      setStick({ x, y, dx: 0, dy: 0 });
    }
  };

  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = drags.current.get(event.pointerId);
    if (!drag) {
      return;
    }
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.isStick) {
      const looks = [...drags.current.values()].filter(
        ({ isStick }) => !isStick,
      );
      if (looks.length > 1) {
        drag.x = event.clientX;
        drag.y = event.clientY;
        const [a, b] = looks;
        const gap = Math.hypot(a.x - b.x, a.y - b.y);
        const start = (pinch.current ??= gap);
        if (gap > start * PINCH_RATIO || gap < start / PINCH_RATIO) {
          pinch.current = gap;
          onZoom(gap > start ? -1 : 1);
        }
        return;
      }
      park.rotate(dx, dy);
      drag.x = event.clientX;
      drag.y = event.clientY;
      return;
    }
    const length = Math.hypot(dx, dy);
    const scale = length > STICK_REACH ? STICK_REACH / length : 1;
    const next = { dx: dx * scale, dy: dy * scale };
    park.setStick(next.dx / STICK_REACH, -next.dy / STICK_REACH);
    setStick((current) => current && { ...current, ...next });
  };

  const handleEnd = (event: PointerEvent<HTMLDivElement>) => {
    const drag = drags.current.get(event.pointerId);
    drags.current.delete(event.pointerId);
    pinch.current = null;
    if (drag?.isStick) {
      park.setStick(0, 0);
      setStick(null);
    }
  };

  const handleWheel = ({ deltaY }: WheelEvent<HTMLDivElement>) => {
    wheel.current += deltaY;
    if (Math.abs(wheel.current) > WHEEL_STEP) {
      onZoom(Math.sign(wheel.current));
      wheel.current = 0;
    }
  };

  return (
    <div
      className={styles.area}
      onWheel={handleWheel}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleEnd}
      onPointerCancel={handleEnd}
    >
      {stick && (
        <div
          className={styles.stick}
          data-running={isRunning}
          style={{ left: stick.x, top: stick.y }}
        >
          <div
            className={styles.knob}
            style={{ transform: `translate(${stick.dx}px, ${stick.dy}px)` }}
          />
        </div>
      )}
    </div>
  );
}
