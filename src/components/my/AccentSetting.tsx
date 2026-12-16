"use client";

import { useSyncExternalStore } from "react";
import {
  ACCENTS,
  getAccentChoice,
  setAccentChoice,
  subscribeAccentChoice,
  type AccentChoice,
} from "@/lib/accent";
import { getAvailableAccents, speak, subscribeVoices } from "@/lib/speak";
import { OptionGroup } from "./OptionGroup";

const SAMPLE = "The meeting starts at nine in the morning.";

const getAvailableKey = () => getAvailableAccents().join();

export function AccentSetting() {
  const choice = useSyncExternalStore(
    subscribeAccentChoice,
    getAccentChoice,
    getAccentChoice,
  );
  const availableKey = useSyncExternalStore(
    subscribeVoices,
    getAvailableKey,
    () => "",
  );
  const available = availableKey.split(",");
  const missing = ACCENTS.filter(({ id }) => !available.includes(id));
  const availableCount = ACCENTS.length - missing.length;

  const options: { id: AccentChoice; label: string; isDisabled: boolean }[] = [
    ...ACCENTS.map(({ id, label }) => ({
      id,
      label,
      isDisabled: !available.includes(id),
    })),
    { id: "mixed", label: "섞어서", isDisabled: availableCount < 2 },
  ];

  const change = (next: AccentChoice) => {
    setAccentChoice(next);
    speak(SAMPLE);
  };

  const note =
    availableCount === 0
      ? "이 기기에서는 발음을 고를 수 없어요."
      : `이 기기에는 ${missing.map(({ label }) => label).join(", ")} 발음이 없어요.`;

  return (
    <OptionGroup
      title="영어 발음"
      name="accent"
      options={options}
      value={choice}
      note={missing.length > 0 ? note : undefined}
      onChange={change}
    />
  );
}
