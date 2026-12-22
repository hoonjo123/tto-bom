"use client";

import { useEffect, useRef, useState } from "react";
import { Rabbit } from "@/components/mascot/Rabbit";
import { useIsDark } from "@/components/theme/useIsDark";
import button from "@/components/ui/button.module.css";
import {
  playBellSound,
  playCarrotSound,
  playCoinSound,
  playCupSound,
  playJumpSound,
  playLiftSound,
  playSplashSound,
  playWingSound,
} from "@/lib/effects";
import { startParkMusic, wakeMusic } from "@/lib/music";
import type { Drink } from "@/lib/park/coffee";
import type {
  Park,
  ParkSound,
  ParkSpot,
  ParkStatus,
} from "@/lib/park/createPark";
import type { Zoom } from "@/lib/park/camera";
import type { TimeOfDay } from "@/lib/park/palettes";
import { CallerMarks } from "./CallerMarks";
import { CarrotCount } from "./CarrotCount";
import { DrinkPanel } from "./DrinkPanel";
import { MusicMenu } from "./MusicMenu";
import { ParkActions } from "./ParkActions";
import { ParkControls } from "./ParkControls";
import { ParkHint } from "./ParkHint";
import { TalkPanel } from "./TalkPanel";
import { TimeSetting } from "./TimeSetting";
import { useParkTalk } from "./useParkTalk";
import { WishPanel } from "./WishPanel";
import { ZoomSetting } from "./ZoomSetting";
import styles from "./ParkScreen.module.css";

const ZOOMS: Zoom[] = ["near", "middle", "far"];

type Panel = "music" | "wish" | "drink" | "talk";

const START_STATUS: ParkStatus = {
  mode: "walking",
  near: null,
  talker: null,
  isAuto: false,
  isRunning: false,
  isRiding: false,
  isReturning: false,
  height: 0,
};

const SOUNDS: Record<ParkSound, () => void> = {
  jump: playJumpSound,
  coin: playCoinSound,
  splash: playSplashSound,
  cup: playCupSound,
  lift: playLiftSound,
  carrot: playCarrotSound,
  bell: playBellSound,
  wings: playWingSound,
};

export function ParkScreen() {
  const viewRef = useRef<HTMLDivElement>(null);
  const [park, setPark] = useState<Park | null>(null);
  const [status, setStatus] = useState(START_STATUS);
  const [hasFailed, setHasFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [chosenTime, setChosenTime] = useState<TimeOfDay | null>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [wish, setWish] = useState("");
  const [zoom, setZoom] = useState<Zoom>("middle");
  const talk = useParkTalk();
  const isDark = useIsDark();
  const time = chosenTime ?? (isDark ? "night" : "day");

  useEffect(() => startParkMusic(), []);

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
        setPanel(null);
        setHasFailed(true);
      }
    };

    import("@/lib/park/createPark")
      .then(({ createPark }) =>
        createPark(canvas, {
          assetPath: "/park",
          onStatus: setStatus,
          onSound: (sound) => SOUNDS[sound](),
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

  useEffect(() => {
    park?.setZoom(zoom);
  }, [park, zoom]);

  useEffect(() => {
    park?.setWordCount(talk.wordCount);
  }, [park, talk.wordCount]);

  const closePanel = () => {
    if (panel === "talk") {
      park?.endTalk();
    }
    setPanel(null);
  };

  const answerTalk = (isCorrect: boolean) => {
    talk.answer(isCorrect);
    park?.answerTalk(isCorrect);
  };

  const stepZoom = (step: number) => {
    setZoom((current) => ZOOMS[ZOOMS.indexOf(current) + step] ?? current);
  };

  const retry = () => {
    setHasFailed(false);
    setStatus(START_STATUS);
    setAttempt((count) => count + 1);
  };

  const visit = (spot: ParkSpot) => {
    if (spot === "talk") {
      talk.ask();
      park?.startTalk();
      setPanel("talk");
    } else if (spot === "boat") {
      park?.boardBoat();
    } else if (spot === "balloon") {
      park?.boardBalloon();
    } else if (spot === "bench") {
      park?.sit();
    } else {
      park?.setAuto(false);
      setPanel(spot === "fountain" ? "wish" : "drink");
    }
  };

  const makeWish = (next: string) => {
    setWish(next);
    setPanel(null);
    park?.makeWish();
  };

  const orderCoffee = (drink: Drink) => {
    setPanel(null);
    park?.orderCoffee(drink);
  };

  return (
    <main className={styles.page} onPointerUpCapture={wakeMusic}>
      <h1 className={styles.title}>산책</h1>
      <div ref={viewRef} className={styles.view} data-ready={park !== null} />
      {park && (
        <>
          {!panel && <CallerMarks park={park} />}
          <ParkControls
            park={park}
            isRunning={status.isRunning}
            isPaused={panel !== null}
            onZoom={stepZoom}
          />
          {(panel === null || panel === "music") && (
            <>
              <ParkActions park={park} status={status} onVisit={visit} />
              <ZoomSetting zoom={zoom} onChange={setZoom} />
            </>
          )}
          {status.mode === "wishing" && (
            <p className={styles.wish} role="status">
              {wish && <strong>{wish}</strong>}
              소원이 분수에 닿았어요. 꼭 이루어질 거예요!
            </p>
          )}
          {(status.mode === "ballooning" || status.mode === "flying") && (
            <p className={styles.height}>높이 {status.height}m</p>
          )}
          {panel && (
            <button
              className={styles.backdrop}
              aria-label="닫기"
              onClick={closePanel}
            />
          )}
          <div className={styles.top}>
            <TimeSetting time={time} onChange={setChosenTime} />
            <div className={styles.side}>
              <MusicMenu
                isOpen={panel === "music"}
                onToggle={() => setPanel(panel === "music" ? null : "music")}
              />
              {panel !== "music" && <CarrotCount count={talk.carrotCount} />}
            </div>
          </div>
          {panel === "wish" && <WishPanel onWish={makeWish} />}
          {panel === "drink" && <DrinkPanel onOrder={orderCoffee} />}
          {panel === "talk" && talk.question && status.talker && (
            <TalkPanel
              talker={status.talker}
              question={talk.question}
              today={talk.todayCount}
              onAnswer={answerTalk}
              onClose={closePanel}
            />
          )}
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
