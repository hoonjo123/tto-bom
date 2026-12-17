"use client";

import { useEffect, useRef, useState } from "react";
import { MusicButton } from "@/components/battle/MusicButton";
import { Rabbit } from "@/components/mascot/Rabbit";
import { useIsDark } from "@/components/theme/useIsDark";
import button from "@/components/ui/button.module.css";
import { startMusic, wakeMusic } from "@/lib/music";
import type { Park, ParkStatus } from "@/lib/park/createPark";
import type { TimeOfDay } from "@/lib/park/palettes";
import { ParkControls } from "./ParkControls";
import { ParkHint } from "./ParkHint";
import { TimeSetting } from "./TimeSetting";
import styles from "./ParkScreen.module.css";

const START_STATUS: ParkStatus = {
  isNearBench: false,
  isSitting: false,
  isAuto: false,
};

export function ParkScreen() {
  const viewRef = useRef<HTMLDivElement>(null);
  const [park, setPark] = useState<Park | null>(null);
  const [status, setStatus] = useState(START_STATUS);
  const [hasFailed, setHasFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [chosenTime, setChosenTime] = useState<TimeOfDay | null>(null);
  const isDark = useIsDark();
  const time = chosenTime ?? (isDark ? "night" : "day");

  useEffect(() => startMusic("park"), []);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) {
      return;
    }
    const canvas = document.createElement("canvas");
    view.append(canvas);
    let isClosed = false;
    let opened: Park | null = null;

    const fail = () => {
      if (!isClosed) {
        setPark(null);
        setHasFailed(true);
      }
    };

    import("@/lib/park/createPark")
      .then(({ createPark }) =>
        createPark(canvas, {
          assetPath: "/park",
          onStatus: setStatus,
          onLost: fail,
        }),
      )
      .then((created) => {
        if (isClosed) {
          created.dispose();
          return;
        }
        opened = created;
        setPark(created);
      })
      .catch(fail);

    return () => {
      isClosed = true;
      opened?.dispose();
      canvas.remove();
    };
  }, [attempt]);

  useEffect(() => {
    park?.setTime(time);
    park?.start();
  }, [park, time]);

  const retry = () => {
    setHasFailed(false);
    setStatus(START_STATUS);
    setAttempt((count) => count + 1);
  };

  return (
    <main className={styles.page} onPointerUpCapture={wakeMusic}>
      <h1 className={styles.title}>산책</h1>
      <div ref={viewRef} className={styles.view} data-ready={park !== null} />
      {park && (
        <>
          <ParkControls park={park} />
          <div className={styles.top}>
            <TimeSetting time={time} onChange={setChosenTime} />
            <MusicButton className={styles.music} />
          </div>
          <div className={styles.actions}>
            {(status.isNearBench || status.isSitting) && (
              <button className={styles.action} onClick={park.toggleSit}>
                {status.isSitting ? "일어나기" : "앉아서 쉬기"}
              </button>
            )}
            <button
              className={styles.action}
              aria-pressed={status.isAuto}
              onClick={() => park.setAuto(!status.isAuto)}
            >
              {status.isAuto ? "산책 멈추기" : "자동 산책"}
            </button>
          </div>
          <ParkHint />
        </>
      )}
      {!park && !hasFailed && (
        <div className={styles.message} role="status">
          <Rabbit pose="walk" width={120} />
          <p>공원으로 가는 중이에요</p>
        </div>
      )}
      {hasFailed && (
        <div className={styles.message} role="alert">
          <p>
            공원을 열지 못했어요.
            <br />
            계속 안 되면 크롬이나 사파리에서 열어 주세요.
          </p>
          <button className={button.secondary} onClick={retry}>
            다시 열기
          </button>
        </div>
      )}
    </main>
  );
}
