"use client";

import { useEffect, useState } from "react";
import { Session } from "@/components/session/Session";
import { SessionResult } from "@/components/session/SessionResult";
import { useSession } from "@/components/session/useSession";
import {
  getTomiMaxHp,
  MONSTER_NAMES,
  pickMonster,
  type MonsterKind,
} from "@/lib/monster";
import { startBattleMusic } from "@/lib/music";
import { buildReview } from "@/lib/quiz";
import { canSpeak } from "@/lib/speak";
import type { Word } from "@/lib/words";
import { Defeat } from "./Defeat";
import { Encounter } from "./Encounter";

type Mistakes = ReadonlySet<number>;

type RoundProps = {
  words: Word[];
  monster: MonsterKind;
  exitMessage: string;
  onWin: (mistakes: Mistakes) => void;
  onLose: (mistakes: Mistakes) => void;
};

function BattleRound({
  words,
  monster,
  exitMessage,
  onWin,
  onLose,
}: RoundProps) {
  const session = useSession(() => buildReview(words, canSpeak()));

  useEffect(() => startBattleMusic(), []);

  return (
    <Session
      session={session}
      battle={{
        monster,
        tomiMaxHp: getTomiMaxHp(words.length),
        onDefeat: (lastMistake) =>
          onLose(new Set(session.mistakes).add(lastMistake.id)),
      }}
      exitMessage={exitMessage}
      onFinish={() => onWin(session.mistakes)}
    />
  );
}

type Props = {
  words: Word[];
  exitMessage: string;
  monster?: MonsterKind;
  gainedExp?: number;
  onWin?: (mistakes: Mistakes) => void;
};

export function BattleSession({
  words,
  exitMessage,
  monster: givenMonster,
  gainedExp,
  onWin,
}: Props) {
  const [monster] = useState(() => givenMonster ?? pickMonster());
  const [phase, setPhase] = useState<"encounter" | "battle" | "won" | "lost">(
    "encounter",
  );
  const [roundMistakes, setRoundMistakes] = useState<Mistakes>(new Set());
  const [allMistakes, setAllMistakes] = useState<Mistakes>(new Set());

  const win = (mistakes: Mistakes) => {
    const total = new Set([...allMistakes, ...mistakes]);
    setAllMistakes(total);
    setPhase("won");
    onWin?.(total);
  };

  const lose = (mistakes: Mistakes) => {
    setRoundMistakes(mistakes);
    setAllMistakes(new Set([...allMistakes, ...mistakes]));
    setPhase("lost");
  };

  switch (phase) {
    case "encounter":
      return (
        <Encounter
          monster={monster}
          wordCount={words.length}
          onStart={() => setPhase("battle")}
        />
      );
    case "battle":
      return (
        <BattleRound
          words={words}
          monster={monster}
          exitMessage={exitMessage}
          onWin={win}
          onLose={lose}
        />
      );
    case "lost":
      return (
        <Defeat
          monster={monster}
          words={words.filter((word) => roundMistakes.has(word.id))}
          onRetry={() => setPhase("battle")}
        />
      );
    case "won":
      return (
        <SessionResult
          title={`${MONSTER_NAMES[monster]}를 물리쳤어요!`}
          description={`${words.length}개 중 ${words.length - allMistakes.size}개는 한 번도 안 틀렸어요.`}
          words={words}
          mistakes={allMistakes}
          gainedExp={gainedExp}
          beatenMonster={monster}
        />
      );
  }
}
