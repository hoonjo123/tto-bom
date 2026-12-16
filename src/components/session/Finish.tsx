import { useEffect } from "react";
import { Fireworks } from "@/components/battle/Fireworks";
import { playFinishSound } from "@/lib/effects";

const SOUND_DELAY_MS = 60;

export function Finish() {
  useEffect(() => {
    const timer = setTimeout(playFinishSound, SOUND_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  return <Fireworks hasBursts={false} />;
}
