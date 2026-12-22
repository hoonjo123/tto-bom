"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MusicButton } from "@/components/battle/MusicButton";
import button from "@/components/ui/button.module.css";
import { Dialog } from "@/components/ui/Dialog";
import { Icon } from "@/components/ui/Icon";
import { useStudyStore } from "@/components/study/StudyProvider";
import type { MonsterKind } from "@/lib/monster";
import { isGraded } from "@/lib/quiz";
import { stopSpeaking } from "@/lib/speak";
import type { Word } from "@/lib/words";
import { ChoiceQuestion } from "./ChoiceQuestion";
import { IntroCard } from "./IntroCard";
import { Lookback } from "./Lookback";
import { MatchQuestion } from "./MatchQuestion";
import { SpellQuestion } from "./SpellQuestion";
import type { useSession } from "./useSession";
import styles from "./Session.module.css";

type Props = {
  session: ReturnType<typeof useSession>;
  exitMessage: string;
  battle?: {
    monster: MonsterKind;
    tomiMaxHp: number;
    onDefeat: (lastMistake: Word) => void;
  };
  onFinish: () => void;
  onKnown?: (word: Word) => void;
};

export function Session({
  session,
  exitMessage,
  battle,
  onFinish,
  onKnown,
}: Props) {
  const router = useRouter();
  const { setNote } = useStudyStore();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { current, solvedCount, totalCount, seenWords, fail, stopListening } =
    session;
  const [lookbackIndex, setLookbackIndex] = useState<number | null>(null);
  const isLookingBack = lookbackIndex !== null;

  useEffect(() => stopSpeaking, [current?.key, lookbackIndex]);

  if (!current) {
    return null;
  }

  const tomiHp = (battle?.tomiMaxHp ?? 0) - session.missCount;

  const solve = () => {
    session.solve();
    if (totalCount - solvedCount === 1) {
      onFinish();
    }
  };

  const battleStatus = battle && {
    monster: battle.monster,
    monsterHp: totalCount - solvedCount,
    monsterMaxHp: totalCount,
    tomiHp,
    tomiMaxHp: battle.tomiMaxHp,
  };

  const handleAnswer = (isCorrect: boolean) => {
    if (isCorrect) {
      solve();
    } else if (battle && tomiHp <= 1 && isGraded(current)) {
      battle.onDefeat(current.word);
    } else {
      fail();
    }
  };

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <button
          className={styles.close}
          onClick={() => dialogRef.current?.showModal()}
          aria-label="그만하기"
        >
          <Icon name="close" />
        </button>
        <div
          className={styles.track}
          role="progressbar"
          aria-label="진행률"
          aria-valuenow={solvedCount}
          aria-valuemin={0}
          aria-valuemax={totalCount}
        >
          <div
            className={styles.bar}
            style={{ width: `${(solvedCount / totalCount) * 100}%` }}
          >
            {solvedCount > 0 && (
              <span key={solvedCount} className={styles.shine} />
            )}
          </div>
        </div>
        {battle && <MusicButton className={styles.music} />}
        {!battle && !isLookingBack && seenWords.length > 0 && (
          <button
            className={styles.back}
            onClick={() => setLookbackIndex(seenWords.length - 1)}
          >
            <Icon name="previous" size={18} />
            이전 단어
          </button>
        )}
      </header>

      {isLookingBack && (
        <Lookback
          words={seenWords}
          index={lookbackIndex}
          onMove={setLookbackIndex}
          onClose={() => setLookbackIndex(null)}
        />
      )}
      <div className={isLookingBack ? styles.hidden : styles.current}>
        {current.kind === "intro" && (
          <IntroCard
            key={current.key}
            word={current.word}
            onNext={solve}
            onKnown={onKnown && (() => onKnown(current.word))}
          />
        )}
        {current.kind === "match" && (
          <MatchQuestion
            key={current.key}
            words={current.words}
            onNext={solve}
          />
        )}
        {current.kind === "choice" && (
          <ChoiceQuestion
            key={current.key}
            question={current}
            battle={battleStatus}
            streak={session.streak}
            onWrong={() => setNote(current.word.id, true)}
            onNext={handleAnswer}
            onStopListening={stopListening}
          />
        )}
        {current.kind === "spell" && (
          <SpellQuestion
            key={current.key}
            question={current}
            battle={battleStatus}
            streak={session.streak}
            onWrong={() => setNote(current.word.id, true)}
            onNext={handleAnswer}
          />
        )}
      </div>

      <Dialog ref={dialogRef} label="그만하기">
        <p>{exitMessage}</p>
        <button
          className={button.primary}
          onClick={() => dialogRef.current?.close()}
        >
          계속 풀기
        </button>
        <button
          className={button.secondary}
          onClick={() => router.push("/", { scroll: false })}
        >
          그만하기
        </button>
      </Dialog>
    </main>
  );
}
