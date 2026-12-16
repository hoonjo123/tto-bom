"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Tomi } from "@/components/mascot/Tomi";
import { useStudy, useStudyStore } from "@/components/study/StudyProvider";
import button from "@/components/ui/button.module.css";
import { Dialog } from "@/components/ui/Dialog";
import {
  DEFAULT_PLAN_DAYS,
  getUnseenWords,
  type PlanDays,
  type StudyMode,
} from "@/lib/plan";
import { words } from "@/lib/words";
import { FreeModeInfo } from "./FreeModeInfo";
import { PlanOptions } from "./PlanOptions";
import styles from "./PlanPicker.module.css";

const MODES: { id: StudyMode; name: string; description: string }[] = [
  { id: "plan", name: "플랜 모드", description: "매일 정해진 만큼" },
  { id: "free", name: "일반 모드", description: "제한 없이 마음껏" },
];

const WARNINGS: Record<StudyMode, { title: string; text: string }> = {
  free: {
    title: "일반 모드로 바꿀까요?",
    text: "지금 플랜과 도착일은 사라져요.\n하루 분량은 스스로 조절해야 해요.\n외운 기록은 그대로 남아요.",
  },
  plan: {
    title: "플랜 모드로 바꿀까요?",
    text: "모든 레슨이 열려 있던 길이 닫히고\n하루에 정해진 레슨만 나와요.\n외운 기록은 그대로 남아요.",
  },
};

export function PlanPicker() {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { plan, progress } = useStudy();
  const { startPlan, startFreeMode } = useStudyStore();
  const [mode, setMode] = useState<StudyMode>(plan?.mode ?? "plan");
  const [days, setDays] = useState<PlanDays>(
    plan?.baseDays ?? DEFAULT_PLAN_DAYS,
  );
  const count = getUnseenWords(words, progress).length;
  const isCurrentMode = plan?.mode === mode;
  const warning = WARNINGS[mode];

  const start = () => {
    if (mode === "free") {
      startFreeMode();
    } else {
      startPlan(days);
    }
    router.push("/", { scroll: false });
  };

  const requestStart = () => {
    if (plan && !isCurrentMode) {
      dialogRef.current?.showModal();
    } else {
      start();
    }
  };

  return (
    <main className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>
          어떻게
          <br />
          산책할까요?
        </h1>
        <Tomi pose="hello" width={118} />
      </div>
      <div className={styles.modes} role="radiogroup" aria-label="모드">
        {MODES.map(({ id, name, description }) => (
          <label key={id} className={styles.mode}>
            <input
              className={styles.radio}
              type="radio"
              name="mode"
              checked={mode === id}
              onChange={() => setMode(id)}
            />
            <strong className={styles.modeName}>{name}</strong>
            <span>{description}</span>
          </label>
        ))}
      </div>
      {mode === "plan" ? (
        <PlanOptions
          days={days}
          wordCount={count}
          isRestart={plan?.mode === "plan"}
          onChange={setDays}
        />
      ) : (
        <FreeModeInfo wordCount={count} />
      )}
      <div className={styles.actions}>
        <button
          className={button.primary}
          disabled={mode === "free" && isCurrentMode}
          onClick={requestStart}
        >
          {mode === "plan"
            ? `${days}일 산책 시작하기`
            : isCurrentMode
              ? "지금 일반 모드예요"
              : "자유롭게 산책하기"}
        </button>
        {plan && (
          <button className={button.secondary} onClick={() => router.back()}>
            바꾸지 않고 돌아가기
          </button>
        )}
      </div>
      <Dialog ref={dialogRef} label={warning.title}>
        <h2 className={styles.warningTitle}>{warning.title}</h2>
        <p className={styles.warningText}>{warning.text}</p>
        <button className={button.primary} onClick={start}>
          네, 바꿀게요
        </button>
        <button
          className={button.secondary}
          onClick={() => dialogRef.current?.close()}
        >
          아니요
        </button>
      </Dialog>
    </main>
  );
}
