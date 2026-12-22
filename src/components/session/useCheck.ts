import { useEffect, useState } from "react";
import { playCorrectSound, playWrongSound } from "@/lib/effects";
import { speak } from "@/lib/speak";

const SPEAK_DELAY_MS = 480;

type Options = {
  isCorrect: boolean;
  streak: number;
  speech: string;
  onWrong: () => void;
};

export function useCheck({ isCorrect, streak, speech, onWrong }: Options) {
  const [isChecked, setIsChecked] = useState(false);

  useEffect(() => {
    if (!isChecked) {
      return;
    }
    const timer = setTimeout(() => speak(speech), SPEAK_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isChecked, speech]);

  const check = () => {
    setIsChecked(true);
    if (isCorrect) {
      playCorrectSound(streak + 1);
    } else {
      playWrongSound();
      onWrong();
    }
  };

  return { isChecked, check };
}
